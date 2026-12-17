<style lang="scss">
@use "./common/styles/variables" as *;
@use "./common/styles/article";
@use "./common/styles/hightlight";

html,
body,
div {
	margin: 0;
	padding: 0;
}

body {
	font-size: 14px;
	font-family: PingFang SC, Helvetica neue, Helvetica, Tahoma, lantinghei sc, Microsoft Yahei, sans-serif;
	-webkit-font-smoothing: antialiased;
	background: #21272c;
}

a {
	text-decoration: none;
}

html {
	--scrollbar-color: #c4c9d4;
}

::-webkit-scrollbar {
	width: 12px;
	height: 12px;
	background-color: transparent;
}

::-webkit-scrollbar-track {
	background-color: transparent;
}

::-webkit-scrollbar-thumb {
	background-color: #fff0;
	background-clip: content-box;
	border-radius: 6px;
	border: 4px solid transparent;
}

*::-webkit-scrollbar-thumb:hover {
	border-width: 2px;
	background-color: var(--scrollbar-color);
}

*:hover::-webkit-scrollbar-thumb {
	background-color: var(--scrollbar-color);
}

#app {
	font-family: 'Avenir', Helvetica, Arial, sans-serif;
	-webkit-font-smoothing: antialiased;
	-moz-osx-font-smoothing: grayscale;
	position: relative;
}

.view-page {
	position: relative;
	box-sizing: border-box;
	min-height: 100vh;
	background: #21272c;
}
</style>
<template>
	<div class="app-root">
		<Navigation/>
		<router-view v-slot="{ Component, route }">
			<KeepAlive :include="keepAliveWhitelist">
				<component :is="Component" :key="route.name" class="view-page" />
			</KeepAlive>
		</router-view>
	</div>
</template>

<script setup lang="ts">
import './common/styles/animation.css'
import Navigation from './components/navigation/index.vue'

/**
 * 视图 keep-alive 白名单：仅名单内的路由组件会被缓存（保留组件状态、避免重复请求）。
 * 元素为组件的 name，需要在对应视图组件里通过 defineOptions({ name }) 声明。
 * 目前只允许博文列表页命中，其余视图每次进入都会重新创建。
 * 若要新增可缓存页面：在目标视图声明 name，并把该 name 加进此数组即可。
 */
const keepAliveWhitelist = ['BlogListPage']
</script>
