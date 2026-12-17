import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { beforeRouterChange, afterRouterChange } from '@/common/view-transition'
import Index from '@/view/index/index.vue'
import BlogList from '@/view/blog-list/index.vue'
import BlogDetail from '@/view/blog-detail/index.vue'

import LabsList from '@/view/labs-list/index.vue'
import PanoList from '@/view/pano-list/index.vue'
import PhotographyList from '@/view/photography-list/index.vue'
import Bless from '@/view/bless/index.vue'
import Friends from '@/view/friends/index.vue'

const routes: RouteRecordRaw[] = [
	{
		path: '/',
		name: 'index',
		component: Index,
		meta: {
			title: '首页'
		}
	},
	{
		path: '/blog/',
		name: 'blogListPage',
		component: BlogList,
		meta: {
			title: '博文'
		}
	},
	{
		path: '/blog/:id',
		name: 'blogDetail',
		component: BlogDetail,
		meta: {
			title: '加载中...'
		}
	},
	{
		path: '/labs/',
		name: 'labs',
		component: LabsList,
		meta: {
			title: '实验室'
		}
	},
	{
		path: '/720/',
		name: 'pano',
		component: PanoList,
		meta: {
			title: '全景摄影'
		}
	},
	{
		path: '/photography/',
		name: 'photography',
		component: PhotographyList,
		meta: {
			title: '摄影'
		}
	},
	{
		path: '/bless/',
		name: 'blessPage',
		component: Bless,
		meta: {
			title: '留言板'
		}
	},
	{
		path: '/friends/',
		name: 'friendsPage',
		component: Friends,
		meta: {
			title: '朋友圈'
		}
	}
]

const router = createRouter({
	history: createWebHistory(),
	routes
})

router.beforeEach(beforeRouterChange)
router.afterEach(afterRouterChange)

export default router
