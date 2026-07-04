import { MAX_HEALTH } from '../../../shared/protocol';
import type { PlayerState } from '../../../shared/protocol';

const KILL_FEED_TTL_MS = 5000;
const KILL_FEED_MAX = 5;

interface KillFeedEntry {
  text: string;
  expiresAt: number;
}

export class HUD {
  private healthFill = document.getElementById('health-fill') as HTMLDivElement;
  private healthText = document.getElementById('health-text') as HTMLSpanElement;
  private killFeedEl = document.getElementById('kill-feed') as HTMLDivElement;
  private scoreboardEl = document.getElementById('scoreboard') as HTMLDivElement;
  private statusEl = document.getElementById('status-message') as HTMLDivElement;
  private hitMarkerEl = document.getElementById('hit-marker') as HTMLDivElement;
  private damageFlashEl = document.getElementById('damage-flash') as HTMLDivElement;
  private menuEl = document.getElementById('menu') as HTMLDivElement;
  private menuError = document.getElementById('menu-error') as HTMLParagraphElement;

  private killFeed: KillFeedEntry[] = [];

  setHealth(health: number): void {
    const pct = Math.max(0, Math.min(100, (health / MAX_HEALTH) * 100));
    this.healthFill.style.width = `${pct}%`;
    this.healthFill.style.backgroundColor = pct < 30 ? '#e63946' : '';
    this.healthText.textContent = String(Math.max(0, Math.round(health)));
  }

  setStatus(text: string): void {
    this.statusEl.textContent = text;
  }

  showHitMarker(): void {
    this.hitMarkerEl.classList.remove('show');
    // Force reflow so the animation restarts if it's still playing.
    void this.hitMarkerEl.offsetWidth;
    this.hitMarkerEl.classList.add('show');
  }

  showDamageFlash(): void {
    this.damageFlashEl.classList.remove('show');
    void this.damageFlashEl.offsetWidth;
    this.damageFlashEl.classList.add('show');
  }

  addKillFeedEntry(text: string): void {
    this.killFeed.push({ text, expiresAt: performance.now() + KILL_FEED_TTL_MS });
    if (this.killFeed.length > KILL_FEED_MAX) this.killFeed.shift();
    this.renderKillFeed();
  }

  tick(): void {
    const now = performance.now();
    const before = this.killFeed.length;
    this.killFeed = this.killFeed.filter((e) => e.expiresAt > now);
    if (this.killFeed.length !== before) this.renderKillFeed();
  }

  updateScoreboard(players: PlayerState[], selfId: string): void {
    const sorted = [...players].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    this.scoreboardEl.innerHTML = sorted
      .map(
        (p) =>
          `<div class="row${p.id === selfId ? ' me' : ''}"><span>${escapeHtml(p.name)}</span><span>${p.kills}/${p.deaths}</span></div>`,
      )
      .join('');
  }

  showMenu(): void {
    this.menuEl.classList.remove('hidden');
  }

  hideMenu(): void {
    this.menuEl.classList.add('hidden');
  }

  setMenuError(text: string): void {
    this.menuError.textContent = text;
  }

  private renderKillFeed(): void {
    this.killFeedEl.innerHTML = this.killFeed.map((e) => `<div>${escapeHtml(e.text)}</div>`).join('');
  }
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
