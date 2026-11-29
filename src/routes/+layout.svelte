<script lang="ts">
  import { asset, resolve } from '$app/paths';
  import '../app.css';
  import { page } from '$app/state';
  import { afterNavigate, goto, replaceState } from '$app/navigation';
  import {
    data,
    newMonth,
    newDeclaration,
    newSchedule,
    byMonth,
    monthLabel,
    dateLabel,
    declarationOf,
    prefilled
  } from '$lib/store.svelte';
  import SettingsDialog from '$lib/SettingsDialog.svelte';
  import { loadTemplate } from '$lib/template.svelte';
  import { onMount } from 'svelte';
  import { copyright } from '$lib/info';
  import { google, logout, resume } from '$lib/google.svelte';
  import type { Declaration } from '$lib/types';

  let { children } = $props();

  // Desktop: Sidebar ein-/ausklappen. Mobil: als Drawer über dem Inhalt.
  let open = $state(true);
  let mobileOpen = $state(false);
  let settingsOpen = $state(false);
  let accountMenu = $state(false);

  const initials = $derived(
    (google.user?.name || google.user?.email || '?').trim().slice(0, 1).toUpperCase()
  );

  // Neue App-Version: der neue Service Worker übernimmt sofort (controllerchange) – dann zum Neuladen auffordern
  let update = $state(false);
  function watchUpdates() {
    if (!('serviceWorker' in navigator)) return;
    if (navigator.serviceWorker.controller)
      // erster Besuch: keine Meldung
      navigator.serviceWorker.addEventListener('controllerchange', () => (update = true));
    const check = () =>
      navigator.serviceWorker
        .getRegistration()
        .then((r) => r?.update())
        .catch(() => {});
    document.addEventListener(
      'visibilitychange',
      () => document.visibilityState === 'visible' && void check()
    );
    setInterval(check, 30 * 60_000);
  }

  // Formularvorlage schon im Hintergrund laden, damit die Vorschau später sofort bereitsteht.
  // Fehler zeigt die Vorschau bzw. „Prüfen“ in den Einstellungen.
  onMount(() => {
    loadTemplate().catch(() => {});
    resume();
    watchUpdates();
  });

  // Nach dem Start: Hash mit den Link-Daten (vom Store übernommen) aus der Adresse entfernen
  // und die Einstellungen zeigen. Nicht in onMount: Dort läuft der Router noch nicht und
  // replaceState wirft einen Fehler.
  afterNavigate(({ type }) => {
    if (type !== 'enter' || !prefilled) return;
    replaceState(`#${page.url.pathname}`, page.state);
    settingsOpen = true;
  });

  const months = $derived([...data.months].sort(byMonth).reverse());

  function toggle() {
    if (matchMedia('(max-width: 768px)').matches) mobileOpen = !mobileOpen;
    else open = !open;
  }

  // Kurzbeschreibung einer Erklärung: Zeitraum der gewählten Monate
  function span(d: Declaration) {
    const ms = data.months.filter((m) => d.monthIds.includes(m.id)).sort(byMonth);
    if (!ms.length) return 'keine Monate';
    const a = monthLabel(ms[0].month),
      b = monthLabel(ms[ms.length - 1].month);
    return a === b ? a : `${a} – ${b}`;
  }

  // Nach Navigation auf Mobil den Drawer schließen
  $effect(() => {
    page.url.pathname;
    mobileOpen = false;
  });
</script>

<div class="app" class:collapsed={!open}>
  <aside class="sidebar" class:mobile-open={mobileOpen}>
    <div class="sidebar-top">
      <button
        class="new"
        onclick={() => goto(resolve('/declaration/[id]', { id: newDeclaration().id }))}
        >＋ Neue Erklärung</button
      >
    </div>
    <nav>
      <p class="label">Verlauf</p>
      {#each data.declarations as d (d.id)}
        <a
          class="item"
          class:active={page.params.id === d.id}
          href={resolve('/declaration/[id]', { id: d.id })}
        >
          {dateLabel(d.date)} <small>{span(d)}</small>
        </a>
      {:else}
        <p class="empty">Noch keine Erklärung</p>
      {/each}

      <button class="new sub" onclick={() => goto(resolve('/month/[id]', { id: newMonth().id }))}
        >＋ Neuer Monat</button
      >
      <p class="label">Monate</p>
      {#each months as m (m.id)}
        <a
          class="item"
          class:active={page.params.id === m.id}
          href={resolve('/month/[id]', { id: m.id })}
        >
          {monthLabel(m.month)}
          <small
            >{m.hours} Std.{m.belowThreshold ? ' · V' : ''}{declarationOf(m.id)
              ? ' · ✓'
              : ''}</small
          >
        </a>
      {:else}
        <p class="empty">Noch kein Monat erfasst</p>
      {/each}

      <button
        class="new sub"
        onclick={() => goto(resolve('/schedule/[id]', { id: newSchedule().id }))}
        >＋ Neuer Stundenplan</button
      >
      <p class="label">Stundenpläne</p>
      {#each data.schedules as s (s.id)}
        <a
          class="item"
          class:active={page.params.id === s.id}
          href={resolve('/schedule/[id]', { id: s.id })}
        >
          {s.name || 'Ohne Namen'}
          <small>{s.soll.reduce((a, b) => a + (b || 0), 0)} Std./Woche</small>
        </a>
      {:else}
        <p class="empty">Noch kein Stundenplan</p>
      {/each}
    </nav>
    <div class="sidebar-bottom">
      {#if google.connected}
        <div class="google-account">
          <button
            class="account"
            aria-haspopup="menu"
            aria-expanded={accountMenu}
            onclick={() => (accountMenu = !accountMenu)}
          >
            {#if google.user?.photo}
              <img class="avatar" src={google.user.photo} alt="" referrerpolicy="no-referrer" />
            {:else}
              <span class="avatar">{initials}</span>
            {/if}
            <span class="name">{google.user?.name || google.user?.email || 'Google-Konto'}</span>
          </button>
          {#if accountMenu}
            <div class="menu" role="menu">
              {#if google.user?.email}<small class="muted">{google.user.email}</small>{/if}
              <button role="menuitem" onclick={() => ((accountMenu = false), logout())}
                >Abmelden</button
              >
            </div>
          {/if}
        </div>
      {/if}
      <button class="account" onclick={() => (settingsOpen = true)}>⚙ Einstellungen</button>
      <nav class="legal" aria-label="Rechtliches">
        {#if __LEGAL_PAGES__}
          <a href={asset('/privacy.html')} target="_blank" rel="noopener">Datenschutz</a>
          <a href={asset('/terms.html')} target="_blank" rel="noopener">Nutzungsbedingungen</a>
        {/if}
        <a href={asset('/THIRD-PARTY-LICENSES.txt')} target="_blank" rel="noopener">Lizenzen</a>
        <span>{copyright}</span>
      </nav>
    </div>
  </aside>

  {#if mobileOpen}
    <button class="backdrop" aria-label="Menü schließen" onclick={() => (mobileOpen = false)}
    ></button>
  {/if}

  <main>
    <header>
      <button class="icon" aria-label="Seitenleiste umschalten" onclick={toggle}>☰</button>
      <a class="title" href={resolve('/')}
        ><img class="logo" src={asset('/logo.png')} alt="" width="28" height="28" />Mehrarbeit NRW</a
      >
    </header>
    {#if update}
      <div class="update" role="status">
        <span>Neue Version verfügbar.</span>
        <button class="secondary" onclick={() => location.reload()}>Neu laden</button>
      </div>
    {/if}
    {@render children()}
  </main>
</div>

<SettingsDialog bind:open={settingsOpen} />
