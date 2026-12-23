import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { ScopeOption, SprintOption } from '../../models/story';
@Component({
  selector: 'app-header',
  imports: [MatSelectModule, MatMenuModule, DatePipe],
  templateUrl: './app-header.html',
  styleUrl: './app-header.scss',
})
export class AppHeader implements OnChanges, OnDestroy {
  @Input() refreshing = false;
  @Output() refreshRequested = new EventEmitter<void>();
  @Input() darkMode = false;
  @Output() themeChanged = new EventEmitter<void>();
  @Input() organization = '';
  personalizing = false;
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly feedbackTimers = new Map<string, ReturnType<typeof setTimeout>>();
  ngOnDestroy() { for (const timer of this.feedbackTimers.values()) clearTimeout(timer); }
  private showSaveStatus(id: string, status: "success" | "error") {
    clearTimeout(this.feedbackTimers.get(id));
    this.saveStatus[id] = status;
    this.feedbackTimers.set(id, setTimeout(() => { delete this.saveStatus[id]; this.feedbackTimers.delete(id); this.changeDetector.markForCheck(); }, 3000));
  }
  saveStatus: Record<string, "success" | "error"> = {};
  preferenceError = '';
  preferences: Record<string, { alias: string; favorite: boolean }> = {};
  private get preferenceKey() {
    return `flowboard:team-preferences:v1:${encodeURIComponent(this.organization.trim().toLowerCase())}:${encodeURIComponent(this.project.trim().toLowerCase())}`;
  }
  ngOnChanges(changes: SimpleChanges) {
    if (!changes['organization'] && !changes['project']) return;
    this.preferences = {};
    this.saveStatus = {};
    this.personalizing = false;
    this.preferenceError = '';
    if (!this.organization || !this.project) return;
    try {
      const stored = JSON.parse(localStorage.getItem(this.preferenceKey) || '{}');
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) throw new Error();
      this.preferences = Object.fromEntries(
        Object.entries(stored).filter(([, value]) => {
          const entry = value as { alias?: unknown; favorite?: unknown };
          return (
            entry &&
            typeof entry.alias === 'string' &&
            entry.alias.length <= 80 &&
            typeof entry.favorite === 'boolean'
          );
        }),
      ) as typeof this.preferences;
    } catch {
      this.preferenceError = 'No se pudieron leer las preferencias de equipos de este navegador.';
    }
  }
  preference(item: ScopeOption) {
    return Object.hasOwn(this.preferences, item.id)
      ? this.preferences[item.id]
      : { alias: '', favorite: false };
  }
  teamLabel(item: ScopeOption) {
    return this.preference(item).alias || item.name;
  }
  get orderedTeams() {
    return [...this.teams].sort(
      (a, b) =>
        Number(this.preference(b).favorite) - Number(this.preference(a).favorite) ||
        this.teamLabel(a).localeCompare(this.teamLabel(b), 'es') ||
        a.name.localeCompare(b.name),
    );
  }
  clearSaveStatus(id: string) { delete this.saveStatus[id]; }
  savePreference(item: ScopeOption, change: Partial<{ alias: string; favorite: boolean }>) {
    if (!this.organization || !this.project) return;
    const entry = { ...this.preference(item), ...change };
    entry.alias = entry.alias.trim();
    if (entry.alias.length > 80) { this.showSaveStatus(item.id, 'error'); return; }
    const next = { ...this.preferences, [item.id]: entry };
    try {
      localStorage.setItem(this.preferenceKey, JSON.stringify(next));
      this.preferences = next;
      this.showSaveStatus(item.id, 'success');
      this.preferenceError = '';
    } catch {
      this.showSaveStatus(item.id, 'error');
      this.preferenceError =
        'No se pudo guardar. Revisá el almacenamiento del navegador e intentá nuevamente.';
    }
  }
  @Input() sessionBusy = false;
  @Output() readonly disconnected = new EventEmitter<void>();
  @Input() projects: ScopeOption[] = [];
  @Input() teams: ScopeOption[] = [];
  @Input() sprints: SprintOption[] = [];
  @Input() project = '';
  @Input() team = '';
  @Input() selectedSprints: string[] = [];
  @Input() busy = false;
  @Input() connected = false;
  @Output() readonly projectChange = new EventEmitter<string>();
  @Output() readonly teamChange = new EventEmitter<string>();
  @Output() readonly sprintsChange = new EventEmitter<string[]>();
  get groups() {
    const date = (s: SprintOption) => {
      const value = Date.parse(s.startDate || s.finishDate || '');
      return Number.isFinite(value) ? value : -Infinity;
    };
    const groups = new Map<string, SprintOption[]>();
    for (const sprint of [...this.sprints].sort((a, b) =>
      date(b) - date(a) || b.name.localeCompare(a.name, 'es', { numeric: true }))) {
      const parts = sprint.path.replaceAll('/', '\\').split('\\');
      parts.pop();
      const area = parts.join(' / ') || this.project;
      const entries = groups.get(area) || [];
      entries.push(sprint);
      groups.set(area, entries);
    }
    return [...groups].map(([key, sprints]) => ({ key, label: 'Sprints de ' + key, sprints }));
  }
}
