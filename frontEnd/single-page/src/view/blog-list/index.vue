<style lang="scss" scoped>
/** 博文列表页 **/
.article-list-page {
  min-height: 600px;
  padding-bottom: 20px;
  background: #dee3e7;
}
.article-list-page .article-list-header {
  height: 300px;
}
.sticky-bar {
  position: sticky;
  top: 56px;
  width: 100%;
  background: #fff;
  border-bottom: 1px solid #c4cdd4;
  z-index: 500;
}
.sticky-body {
  display: flex;
  align-items: start;
  padding: 12px 0;
}
.sticky-body .tag-list {
  flex-grow: 1;
  width: 200px;
  margin-right: 10px;
}
.list-type-switch {
  position: relative;
  width: 30px;
  background: #f1f3f4;
}
.list-type-switch i {
  position: absolute;
  width: 8px;
  height: 8px;
  background: #bec6ca;
  transition: 0.2s;
}
.list-type-switch i:nth-child(1) {
  top: 5px;
  left: 5px;
}
.list-type-switch i:nth-child(2) {
  top: 5px;
  left: 15px;
}
.list-type-switch i:nth-child(3) {
  top: 15px;
  left: 5px;
}
.list-type-switch i:nth-child(4) {
  top: 15px;
  left: 15px;
}
.list-type-switch.active i {
  width: 18px;
  height: 3px;
  left: 5px;
}
.list-type-switch.active i:nth-child(1) {
  top: 6px;
}
.list-type-switch.active i:nth-child(4) {
  top: 12px;
}
.list-type-switch.active i:nth-child(3) {
  top: 18px;
}
.list-type-switch.active i:nth-child(2) {
  left: 15px;
  width: 0;
  height: 0;
}
@media (max-width: 600px) {
  .sticky-body {
    padding: 7px 0;
  }
}
</style>
<template>
<div class="article-list-page">
	<div class="article-list-header">
		<headerBanner
			:photoGraphaList="photoGraphaList"
			:photoGraphaIndex="photoGraphaIndex"
			@nextIndex="nextIndex"
		/>
	</div>
	<div class="sticky-bar">
		<Container class="sticky-body">
			<tagList />
			<Button
				size="small"
				@click="toggleArchivesList"
				:class="['list-type-switch', useListMode ? 'active' : '']"
			>
				<i></i><i></i><i></i><i></i>
			</Button>
		</Container>
	</div>
	<Container>
		<archivesList v-if="useListMode"/>
		<stickList v-else/>
	</Container>
	<Footer />
</div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import headerBanner from '@/components/header-banner/index.vue'
import stickList from './stick-list.vue'
import archivesList from './archives-list.vue'
import tagList from './tag-list.vue'
import image1 from './images/architecture-b3.jpg'
import image2 from './images/architecture-b3-2.jpg'

// 供 App.vue 的 keep-alive 白名单按 name 命中（当前仅博文列表页被缓存）
defineOptions({ name: 'BlogListPage' })

const photoGraphaList = [
	{
		imgSrc: image1,
		htmlSrc: 'https://bh-lay.tuchong.com/27040825/?from=bh-lay',
		title: '讯飞数据中心',
		author: '剧中人'
	}, {
		imgSrc: image2,
		htmlSrc: 'https://bh-lay.tuchong.com/27040825/?from=bh-lay',
		title: '讯飞数据中心',
		author: '剧中人'
	}
]
// 头图索引持久化：每次打开（含刷新）轮换到下一张，避免模块变量在刷新后重置为 0 导致永远是第一张。
const headerIndexKey = 'blog-header-index'
function getInitialIndex (): number {
	try {
		const saved = Number(localStorage.getItem(headerIndexKey))
		if (Number.isInteger(saved) && saved >= 0 && saved < photoGraphaList.length) {
			return saved
		}
	} catch (_) {
		// localStorage 不可用时回退到 0
	}
	return 0
}
const photoGraphaIndex = ref(getInitialIndex())
const useListMode = ref(localStorage.getItem('blog-layout') === 'list')

const route = useRoute()
const tag = computed(() => (route.query.tag as string) || '')

function nextIndex (index: number) {
	try {
		localStorage.setItem(headerIndexKey, String(index))
	} catch (_) {
		// 存储不可用时保持内存轮换，避免抛错中断渲染
	}
}

function toggleArchivesList () {
	useListMode.value = !useListMode.value
	localStorage.setItem('blog-layout', useListMode.value ? 'list' : 'card')
}
</script>
