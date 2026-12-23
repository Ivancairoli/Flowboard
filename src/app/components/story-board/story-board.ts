import { Component, Input, Output, EventEmitter, model, HostListener, ElementRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { StoryFilters } from '../story-filters/story-filters';
import { StoryCard } from '../story-card/story-card';
import { Story, TeamMember, TeamCapacity } from '../../models/story';
import { STORY_STAGES, storyStage } from '../../models/story-stage';

@Component({
  selector: 'app-story-board',
  imports: [MatButtonModule, StoryFilters, StoryCard],
  templateUrl: './story-board.html',
  styleUrl: './story-board.scss',
})
export class StoryBoard {
  @ViewChild('capacityPanel') capacityPanel?: ElementRef<HTMLDetailsElement>;
  @HostListener('document:click', ['$event'])
  closeCapacityOutside(event: MouseEvent) {
    const panel = this.capacityPanel?.nativeElement;
    if (panel?.open && event.target instanceof Node && !panel.contains(event.target)) panel.open = false;
  }
  @HostListener('document:keydown.escape')
  closeCapacity() {
    const panel = this.capacityPanel?.nativeElement;
    if (panel?.open) {
      panel.open = false;
      panel.querySelector('summary')?.focus();
    }
  }

  capacityPercent(total: number, pending: number) {
    return total > 0 ? Math.min(100, Math.max(0, pending / total * 100)) : pending > 0 ? 100 : 0;
  }
  @Input() capacity: TeamCapacity[] = [];
  @Input() team = "";
  get columns() {
    const stages = [
      ...STORY_STAGES,
      ...(this.status() === 'Sin clasificar' || this.stories.some((story) => !story.stage)
        ? [{ name: 'Sin clasificar', color: '#7a8597', background: '#f0f3f7' }]
        : []),
    ];
    if (this.status() === 'Bloqueada') {
      return [
        {
          name: 'Bloqueada',
          color: '#c44f5b',
          background: '#fff0f1',
          number: null,
          stories: this.stories.filter((story) => story.blocked || story.status === 'Bloqueada'),
        },
      ];
    }
    return stages
      .map((stage, index) => ({
        ...stage,
        number: index + 1,
        stories: this.stories.filter((story) => storyStage(story) === stage.name),
      }))
      .filter((column) => this.status() === 'Todos' || column.name === this.status());
  }
  @Input({ required: true }) stories!: Story[];
  @Input({ required: true }) total!: number;
  @Input({ required: true }) owners!: TeamMember[];
  @Input() loading = false;
  @Input() hasLoaded = false;
  @Input() selected: Story | null = null;
  readonly query = model('');
  readonly status = model('Todos');
  readonly owner = model('Todos');
  @Output() readonly storySelected = new EventEmitter<Story>();
  @Output() readonly filtersCleared = new EventEmitter<void>();
}
