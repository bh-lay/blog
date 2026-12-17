import type { RouteLocationNormalized } from 'vue-router'
import { nextTick } from 'vue'
import './view-transition.scss'

interface ArticleData {
	id?: string
	[key: string]: any
}

const isSupportViewTransition = !!(document as any).startViewTransition
const baseRouterTransitionClass = 'base-router-transition'
const articleRouterTransitionClass = 'article-router-transition'

let hasClickArticleBefore = false
let lastClickedArticleData: ArticleData | null = null
// 记录视图节点被冻结前的滚动位置。WeakMap 以节点为 key：节点销毁后条目自动回收，
// 而 keep-alive 复用的正是同一个节点，因此恢复时能精确匹配到离开时的位置。
const frozenScrollTops = new WeakMap<HTMLElement, number>()

export function markArticleClick(clickedNode: Element | null, articleData: ArticleData) {
	if (!clickedNode) {
		return
	}
	// view-transition-name 必须在同一时刻全局唯一。上一次点击的列表节点在转场结束后
	// 仍带着 router-transition-article-item 类（keep-alive 复用节点，类不会自动消失）。
	// 若不清掉，第二次点击时新旧两个节点都会命中 article-head-view，形成同名冲突，
	// 浏览器会跳过整个转场、动画失效。故每次点击前先移除所有旧标记，只标记当前节点。
	document.querySelectorAll('.router-transition-article-item').forEach((el) => {
		el.classList.remove('router-transition-article-item')
	})
	hasClickArticleBefore = true
	lastClickedArticleData = articleData
	clickedNode.classList.add('router-transition-article-item')
}

export function getLastClickedArticle(): ArticleData | null {
	const lastData = lastClickedArticleData
	lastClickedArticleData = null
	return lastData
}

function getScrollTop(): number {
	return Math.max(document.documentElement.scrollTop, document.body.scrollTop)
}

// 冻结旧视图：把窗口滚动位置转移到视图节点内部，供 view transition 生成正确的旧快照。
// 返回被冻结的节点，供转场结束后还原样式；同时记下滚动位置供 keep-alive 恢复。
function setBodyScrollToRouteView(): HTMLElement | null {
	const node = document.querySelector<HTMLElement>('.view-page')
	if (!node) {
		return null
	}
	const scrollTop = getScrollTop()
	node.style.height = '100vh'
	node.style.overflow = 'hidden'
	node.scrollTop = scrollTop
	frozenScrollTops.set(node, scrollTop)
	return node
}

// 移除冻结期间写入的内联样式，使视图恢复正常文档流与自适应高度。
function restoreFrozenStyle(node: HTMLElement | null) {
	if (!node) {
		return
	}
	node.style.removeProperty('height')
	node.style.removeProperty('overflow')
}

export function beforeRouterChange(
	to: RouteLocationNormalized,
	from: RouteLocationNormalized
) {
	const isFirstPage = !from.name
	const isSameView = to.name === from.name
	if (isFirstPage || isSameView || !isSupportViewTransition) {
		return
	}

	const addClassForTransition = hasClickArticleBefore
		? articleRouterTransitionClass
		: baseRouterTransitionClass
	const frozenNode = setBodyScrollToRouteView()
	document.documentElement.classList.add(addClassForTransition)
	// 返回一个 Promise，并在 startViewTransition 回调内 resolve：旧快照捕获后、过渡开始前
	// 完成导航，使切换后的 DOM 被过渡动画捕获。去掉 next 参数后不再触发弃用警告。
	return new Promise<void>((resolve) => {
		const viewTransition = (document as any).startViewTransition(() => {
			window.scrollTo(0, 0)
			resolve()
		})
		viewTransition.finished.finally(() => {
			document.documentElement.classList.remove(addClassForTransition)
			hasClickArticleBefore = false
			// 转场结束后清掉旧视图上的冻结样式，避免它被 keep-alive 缓存后带着残留样式恢复
			restoreFrozenStyle(frozenNode)
		})
	})
}

/**
 * 在 router.afterEach 中调用：新视图挂载后，若它是从 keep-alive 恢复的，
 * 则把窗口滚动位置还原到离开它时的位置。视图节点与 frozenScrollTops 的 key 一致即命中。
 */
export function afterRouterChange() {
	nextTick(() => {
		const node = document.querySelector<HTMLElement>('.view-page')
		if (!node) {
			return
		}
		const scrollTop = frozenScrollTops.get(node)
		if (scrollTop === undefined) {
			return
		}
		// 读取后即删除，避免同一节点后续进入时重复恢复
		frozenScrollTops.delete(node)
		// 兜底清一次样式：若上一次转场的 finished 尚未触发，恢复的视图可能仍带着冻结样式
		restoreFrozenStyle(node)
		window.scrollTo(0, scrollTop)
	})
}
