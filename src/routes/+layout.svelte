<script lang="ts">
	import '../app.css';

	let { children } = $props();
</script>

<svelte:head>
	<meta name="theme-color" content="#1e3a8a" />
</svelte:head>

{@render children()}
