<style lang="scss" scoped>
.stick-list {
  padding-top: 20px;
}
.status {
  height: 52px;
  margin-bottom: 20px;
}
.article-item {
  overflow: hidden;
  background: #fff;
  transition: box-shadow 0.3s ease-out;
  transition-delay: 0.1s;
}
.article-item .article-item-link {
  text-decoration: none;
  cursor: pointer;
}
.article-item .title {
  display: block;
  padding: 1em 0.5em 0.2em;
  font-weight: normal;
  line-height: 1.5em;
  text-align: center;
  font-size: 18px;
  color: #22252a;
  outline: none;
}
.article-item img {
  display: block;
  background: #eee;
  max-width: 100%;
  margin: auto;
}
.article-item .info {
  padding: 20px;
  line-height: 1.4;
  font-size: 13px;
  color: #8a98a8;
  text-indent: 2em;
}
.article-item .label {
  position: absolute;
  top: 0;
  right: 0;
  width: 30px;
  height: 30px;
  background: #f70;
  border: 1px solid #c7cdd1;
  border-width: 0 0 1px 1px;
}
.article-item .label:before {
  position: absolute;
  content: '';
  width: 0;
  height: 0;
  top: 0;
  right: 0;
  border: 1px solid #fff;
  border-width: 0 30px 30px 0;
  border-color: transparent transparent #fff transparent;
}
.article-item .label span {
  position: absolute;
  display: block;
  top: 0;
  right: 0;
  width: 100%;
  height: 100%;
  -webkit-transform: rotate(45deg) scale(0.8);
  transform: rotate(45deg) scale(0.8);
  text-align: center;
  line-height: 15px;
  color: #fff;
}
.article-item footer {
  display: flex;
  align-items: center;
  padding: 7px 15px;
  border-top: 1px solid #edeff3;
  background: #f9fafb;
  line-height: 24px;
}
.article-item footer .tags {
  flex-grow: 1;
}
.article-item footer .time {
  white-space: nowrap;
  color: #7e94a9;
  font-size: 12px;
}
.article-item.pure-text .link {
  background: url("./blog-card.jpg") no-repeat top right #fff;
  background-size: 170px 34px;
}
.article-item:hover {
  box-shadow: 5px 10px 10px -5px rgba(0,0,0,0.2);
}
@media (max-width: 600px) {
  .stick-list {
    padding-top: 10px;
  }
  .article-item .title {
    padding: 1em 0 0.2em;
    font-size: 14px;
  }
  .article-item .info {
    padding: 5px 10px 15px;
    font-size: 12px;
  }
  .article-item footer .tags {
    display: none;
  }
  .article-item.pure-text .link {
    padding-top: 5px;
    background-size: 85px 17px;
  }
}
</style>
<template>
<div class="stick-list">
	<div ref="scrollMark"></div>
	<Stick
		:list="list"
		imgKey="cover"
		:columnWidth="isMobile ? 170 : 280"
		:columnSpacing="isMobile ? 6 : 10"
		@onScrollEnd="loadMore"
	>
		<template #default="scope">
			<div :class="['article-item', !scope.data.cover ? 'pure-text' : '']">
				<div class="article-item-link" @click="handleArticleClick($event, scope.data)">
					<div class="label" v-if="scope.data.is_new"><span>new</span></div>
					<img v-if="scope.data.cover" :src="imgHosting(scope.data.cover, 'zoom', 420)" :alt="scope.data.title" />
					<div class="title">{{scope.data.title}}</div>
					<div class="info">{{scope.data.intro}}</div>
				</div>
				<footer>
					<div class="tags">
						<blog-tag
							v-for="(tag, index) in scope.data.tags"
							:key="index"
							:tag="tag"
						/>
					</div>
					<div class="time" :title="timeFormat(scope.data.time_show)">{{ dateDiff(scope.data.time_show) }}</div>
				</footer>
			</div>
		</template>
	</Stick>
	<div class="status" v-loading="isLoading"></div>
</div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, onBeforeRouteUpdate } from 'vue-router'
import Stick from '@/components/common/stick.vue'
import { markArticleClick } from '@/common/view-transition'
import BlogTag from '@/components/common/blog-tag.vue'
import { dateDiff, imgHosting } from '@/filters'
import { timeFormat } from '@/ui-library/filters'

const prefixBlogList = (list: any[]) => {
	list = list || []

	const now = new Date().getTime()
	list.forEach(item => {
		// 三个月内的博文都算新闻章
		item.is_new = (now - item.time_show) / (1000 * 60 * 60 * 24) < 90
	})

	return list
}

const page = ref({
	skip: 0,
	tag: '',
	limit: 20,
	count: Infinity
})
const list = ref<any[]>([])
const isLoading = ref(false)
const isMobile = ref(window.innerWidth < 600)
const scrollMark = ref<HTMLElement | null>(null)

const route = useRoute()
const router = useRouter()
const tag = computed(() => (route.query.tag as string) || '')

function refresh () {
	page.value.skip = 0
	list.value = []
	loadMore()
	scrollMark.value && scrollMark.value.scrollIntoView({
		behavior: 'smooth',
		block: 'center',
		inline: 'nearest'
	})
}

function handleArticleClick (event: MouseEvent, articleData: any) {
	const matchedNode = (event.target as HTMLElement).closest('.article-item-link')
	markArticleClick(matchedNode, articleData)
	router.push({
		name: 'blogDetail',
		params: {
			id: articleData.id
		}
	})
}

function loadMore () {
	// 防止重复加载
	if (isLoading.value) {
		return
	}
	// 超出总量不加载
	if (page.value.skip >= page.value.count) {
		return
	}
	isLoading.value = true
	fetch(`/api/blog?skip=${page.value.skip}&limit=${page.value.limit}&tag=${tag.value}`, {
		method: 'GET'
	})
		.then(response => response.json())
		.then(data => {
			page.value.count = data.count
			page.value.skip += page.value.limit
			const blogList = prefixBlogList(data.list)
			list.value = list.value.concat(blogList)
		})
		.catch(() => {})
		.then(() => {
			isLoading.value = false
		})
}

onMounted(() => {
	loadMore()
})

// 仅在列表组件被复用、且 query（tag/page）真正变化时重载。
// 进出博文详情会触发 keep-alive 的 deactivate/activate，组件不会被复用，
// 因此这里不会误触发，返回列表时能保留已加载的数据和滚动进度。
onBeforeRouteUpdate((to, from) => {
	if (to.query.tag !== from.query.tag || to.query.page !== from.query.page) {
		refresh()
	}
})
</script>
