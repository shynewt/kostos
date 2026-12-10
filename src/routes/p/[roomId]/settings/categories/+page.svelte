<script lang="ts">
	import { page } from '$app/state';
	import EmojiListEditor from '$lib/components/EmojiListEditor.svelte';
	import type { EditorItem } from '$lib/components/EmojiListEditor.svelte';
	import ScreenAppBar from '$lib/components/ScreenAppBar.svelte';
	import SettingsGroup from '$lib/components/SettingsGroup.svelte';
	import SettingsRow from '$lib/components/SettingsRow.svelte';
	import TabBar from '$lib/components/TabBar.svelte';
	import { addCategory, generateId, removeCategory, updateCategory, updateProject } from '$lib/sync/doc';
	import { useRoom } from '$lib/sync/useRoom.svelte';

	const roomId = $derived(page.params.roomId ?? '');
	const room = $derived(useRoom(roomId));
	$effect(() => room.observe());

	const handle = $derived(room.handle);
	const project = $derived(room.project);

	function onAdd(input: Omit<EditorItem, 'id'>) {
		addCategory(handle, { id: generateId(), name: input.name, emoji: input.emoji });
	}

	function onUpdate(id: string, updates: Partial<Omit<EditorItem, 'id'>>) {
		updateCategory(handle, id, updates);
	}
</script>

<svelte:head>
	<title>Categories · {project?.name ?? 'Kostos'}</title>
</svelte:head>

<div class="screen" data-page="categories">
	<ScreenAppBar title="Categories" backHref="/p/{roomId}/settings" />

	<div class="scroll">
		<p class="dim intro">Label expenses by what they were for.</p>

		{#if project}
			<div class="section-head">
				<div class="eyebrow">All categories</div>
				<span class="dim mono section-count">{project.categories.length}</span>
			</div>
			<div class="card editor-card">
				<EmojiListEditor
					items={project.categories}
					fallbackEmoji="📦"
					{onUpdate}
					onRemove={(id) => removeCategory(handle, id)}
					{onAdd}
				/>
			</div>

			<SettingsGroup
				heading="Fill in the category"
				footnoteId="category-guess-note"
				footnote="Typing “Lunch” picks the category this group used for lunch before. Without one, common words like “taxi” or “supermercado” suggest a category, in several languages. You can always change it. These settings apply to everyone in the group."
			>
				<SettingsRow
					title="From past expenses"
					describedBy="category-guess-note"
					checked={project.guessCategoryFromHistory !== false}
					ontoggle={(on) => updateProject(handle, { guessCategoryFromHistory: on })}
				>
					{#snippet icon()}<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" />{/snippet}
				</SettingsRow>
				<SettingsRow
					title="From common words"
					describedBy="category-guess-note"
					checked={project.guessCategoryFromWords !== false}
					ontoggle={(on) => updateProject(handle, { guessCategoryFromWords: on })}
				>
					{#snippet icon()}<path d="M4 7V5h16v2M9 19h6M12 5v14" />{/snippet}
				</SettingsRow>
			</SettingsGroup>
		{/if}
	</div>
	<TabBar {roomId} active="group" />
</div>

<style>
	.intro {
		margin: 4px 2px 8px;
		font-size: 12px;
		line-height: 1.5;
	}

	.section-count {
		font-size: 11px;
	}

	.editor-card {
		padding: 10px 14px;
	}
</style>
