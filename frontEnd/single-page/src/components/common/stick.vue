<style lang="scss" scoped>
.vue-stick-outer {
  position: relative;
}
.vue-stick-outer .stick-fade-in {
  transition: 0s;
  animation: stickFadeIn 0.5s ease both;
}
@keyframes stickFadeIn {
  0% {
    opacity: 0;
    transform: translateX(-20px);
  }
  100% {
    opacity: 1;
    transform: translateX(0);
  }
}
</style>
<template>
	<div class="vue-stick-outer" ref="outer" :style="{ height: outerHeight + 'px' }">
		<div
			v-for="item in localList"
			:key="item.id"
			class="vue-stick-item"
			:ref="(el) => setItemRef(el, item)"
			:style="{
				position: item.style.position,
				visibility: item.style.visibility,
				width: Math.round(item.style.width) + 'px',
				top: item.style.top + 'px',
				left: item.style.left + 'px'
			}"
		>
			<slot :data="item.data" />
		</div>
	</div>
</template>
<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, onActivated, onDeactivated, nextTick } from 'vue'

interface StickItemStyle {
	position: 'absolute' | 'relative'
	top: number
	left: number
	width: number
	visibility: 'hidden' | 'visible'
}

interface StickItem {
	id: number
	prepared: boolean
	data: any
	style: StickItemStyle
}

const props = withDefaults(defineProps<{
	list?: any[]
	columnWidth?: number
	columnSpacing?: number
	animationClass?: string
	loadTriggerDistance?: number
	imgKey?: string
}>(), {
	list: () => [],
	columnWidth: 280,
	columnSpacing: 10,
	animationClass: 'stick-fade-in',
	loadTriggerDistance: 1000,
	imgKey: ''
})

const emit = defineEmits<{ (e: 'onScrollEnd'): void }>()

const outer = ref<HTMLElement | null>(null)
const localList = ref<StickItem[]>([])
const outerHeight = ref(200)
const outerWidth = ref(-1)
const columnWidthInUse = ref(0)
const columnCount = ref(0)

const itemRefs = new Map<number, HTMLElement>()
let lastRowBottomPosition: number[] = []
let widgetIDMax = 0
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let lastTriggerScrollTime = 0
// keep-alive 停活期间组件的 DOM 会被 Vue 移入隐藏容器，此时读到的 clientWidth 为 0。
// 用该标志屏蔽停活期的尺寸变化回调，避免用错误宽度重排导致列表位置错位。
let isActive = true

const setItemRef = (el: any, item: StickItem) => {
	if (el) {
		itemRefs.set(item.id, el as HTMLElement)
	} else {
		itemRefs.delete(item.id)
	}
}

function buildLayout (): boolean {
	const width = outer.value ? outer.value.clientWidth : 0
	// 宽度为 0 说明组件尚未挂载或正处于 keep-alive 停活的隐藏容器中，
	// 此时布局数据无效，跳过重排以免污染 outerWidth / 列宽。
	if (width <= 0) return false
	if (width !== outerWidth.value) {
		outerWidth.value = width
		lastRowBottomPosition = []
		columnCount.value = Math.max(Math.floor((width + props.columnSpacing) / (props.columnWidth + props.columnSpacing)), 1)
		if (columnCount.value === 1) {
			columnWidthInUse.value = width
		} else {
			columnWidthInUse.value = (width + props.columnSpacing) / columnCount.value - props.columnSpacing
		}
		return true
	}
	return false
}

function refresh (force?: boolean) {
	if (buildLayout() || force) {
		localList.value.forEach((item) => {
			item.style.visibility = 'hidden'
			item.style.width = columnWidthInUse.value
		})
		nextTick(() => {
			lastRowBottomPosition = []
			localList.value.forEach((item) => {
				const el = itemRefs.get(item.id)
				if (item.prepared && el) {
					fixItemPosition(el, item)
				}
			})
		})
	}
}

function fixItemPosition (el: HTMLElement, item: StickItem) {
	if (!el || !item) return
	const clientHeight = el.clientHeight
	let top = 0
	let col: number
	if (lastRowBottomPosition.length < columnCount.value) {
		col = lastRowBottomPosition.length
		lastRowBottomPosition.push(clientHeight)
	} else {
		const minBottom = Math.min.apply(null, lastRowBottomPosition)
		col = lastRowBottomPosition.indexOf(minBottom)
		top = minBottom + props.columnSpacing
	}
	item.style.position = 'absolute'
	item.style.visibility = 'visible'
	item.style.top = top
	item.style.left = col * (columnWidthInUse.value + props.columnSpacing)
	lastRowBottomPosition[col] = top + clientHeight
	outerHeight.value = Math.max.apply(null, lastRowBottomPosition) + props.columnSpacing
}

function waitImgLoaded (src: string, callback?: () => void) {
	if (src) {
		const img = new Image()
		let cb: (() => void) | null = callback || null
		let timer: ReturnType<typeof setInterval>
		const finish = () => {
			clearInterval(timer)
			cb && cb()
			cb = null
		}
		img.onerror = img.onload = finish
		timer = setInterval(() => {
			if (img.width > 1) finish()
		}, 2)
		img.src = src
	} else {
		setTimeout(() => callback && callback(), 0)
	}
}

function addItem (data: any) {
	const item: StickItem = {
		id: widgetIDMax++,
		prepared: false,
		data,
		style: {
			position: 'relative',
			top: 0,
			left: 0,
			width: columnWidthInUse.value,
			visibility: 'hidden'
		}
	}
	localList.value.push(item)
	nextTick(() => {
		const el = itemRefs.get(item.id)
		if (!el) return
		const img = el.querySelector('img')
		waitImgLoaded(img ? img.getAttribute('src') || '' : '', () => {
			item.prepared = true
			el.classList.add(props.animationClass)
			setTimeout(() => el.classList.remove(props.animationClass), 1000)
			fixItemPosition(el, item)
		})
	})
}

function syncList () {
	const list = props.list || []
	const localData = localList.value.map((item) => item.data)
	list.forEach((data) => {
		if (localData.indexOf(data) === -1) addItem(data)
	})
	let changed = false
	for (let i = localData.length - 1; i >= 0; i--) {
		if (list.indexOf(localData[i]) === -1) {
			localList.value.splice(i, 1)
			changed = true
		}
	}
	if (changed) refresh(true)
}

function scrollListener () {
	// 停活期间不响应滚动：组件被 keep-alive 缓存时 DOM 已移入隐藏容器，
	// 但 scroll 监听仍挂在 document 上，此时读到的是外层页面（如详情页）的滚动，
	// 会误触发 onScrollEnd 让隐藏的列表错误地加载更多。
	if (!isActive) return
	const now = new Date().getTime()
	if (
		now - lastTriggerScrollTime > 500 &&
		Math.max(document.documentElement.scrollTop, document.body.scrollTop) + window.innerHeight + props.loadTriggerDistance >= document.body.scrollHeight
	) {
		emit('onScrollEnd')
		lastTriggerScrollTime = now
	}
}

function resizeListener () {
	// 停活期间不响应尺寸变化：DOM 已移入隐藏容器，测得的宽度不可信。
	if (!isActive) return
	if (resizeTimer) clearTimeout(resizeTimer)
	resizeTimer = setTimeout(() => refresh(), 500)
}

onMounted(() => {
	lastRowBottomPosition = []
	document.addEventListener('scroll', scrollListener)
	window.addEventListener('resize', resizeListener)
	buildLayout()
	syncList()
})

onBeforeUnmount(() => {
	document.removeEventListener('scroll', scrollListener)
	window.removeEventListener('resize', resizeListener)
	if (resizeTimer) clearTimeout(resizeTimer)
})

// 重新激活时用当前真实宽度重排：离开期间窗口尺寸可能已变化，
// buildLayout 会命中宽度差并重新计算列数与列宽，修正可能存在的错位。
onActivated(() => {
	isActive = true
	refresh()
})

// 停活后丢弃排队中的重排任务，避免定时器在隐藏容器中以 0 宽度执行。
onDeactivated(() => {
	isActive = false
	if (resizeTimer) {
		clearTimeout(resizeTimer)
		resizeTimer = null
	}
})

watch(() => props.list, () => syncList())
</script>
