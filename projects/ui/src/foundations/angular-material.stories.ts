import {ChangeDetectionStrategy, Component} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatCardModule} from '@angular/material/card';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatInputModule} from '@angular/material/input';
import {MatMenuModule} from '@angular/material/menu';
import {MatRadioModule} from '@angular/material/radio';
import {MatSelectModule} from '@angular/material/select';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatSliderModule} from '@angular/material/slider';
import {MatTabsModule} from '@angular/material/tabs';
import {type Meta, moduleMetadata, type StoryObj} from '@storybook/angular';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'cmn-story-material',
  imports: [
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatInputModule,
    MatMenuModule,
    MatRadioModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatSliderModule,
    MatTabsModule,
  ],
  template: `
    <div class="flex max-w-xl flex-col gap-cmn-4 text-text-primary">
      <div class="flex flex-wrap items-center gap-cmn-3">
        <button matButton="filled" type="button">Save</button>
        <button matButton="tonal" type="button">Duplicate</button>
        <button matButton="outlined" type="button">Export</button>
        <button matButton type="button">Cancel</button>
        <button [matMenuTriggerFor]="menu" matButton="outlined" type="button">More</button>
        <mat-menu #menu="matMenu">
          <button mat-menu-item type="button">Rename</button>
          <button mat-menu-item type="button">Archive</button>
        </mat-menu>
      </div>

      <mat-card appearance="outlined">
        <mat-card-content>
          <div class="flex flex-col items-start gap-cmn-3">
            <mat-form-field appearance="outline">
              <mat-label>Name</mat-label>
              <input matInput value="Emergency fund" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Currency</mat-label>
              <mat-select value="EUR">
                <mat-option value="EUR">EUR</mat-option>
                <mat-option value="USD">USD</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-checkbox checked>Include in net worth</mat-checkbox>
            <mat-slide-toggle checked>Sync every night</mat-slide-toggle>
            <mat-radio-group class="flex flex-wrap gap-cmn-3" aria-label="Period" value="month">
              <mat-radio-button value="month">Monthly</mat-radio-button>
              <mat-radio-button value="year">Yearly</mat-radio-button>
            </mat-radio-group>
            <mat-slider max="100" min="0">
              <input aria-label="Share" matSliderThumb value="40" />
            </mat-slider>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-tab-group>
        <mat-tab label="Overview">
          <p class="py-cmn-3 text-cmn-sm">Balances and the last month of movements.</p>
        </mat-tab>
        <mat-tab label="History">
          <p class="py-cmn-3 text-cmn-sm">Every change to this account.</p>
        </mat-tab>
      </mat-tab-group>
    </div>
  `,
})
class StoryMaterialComponent {}

const meta: Meta<StoryMaterialComponent> = {
  title: 'Foundations/Angular Material',
  decorators: [moduleMetadata({imports: [StoryMaterialComponent]})],
};

export default meta;
type Story = StoryObj<StoryMaterialComponent>;

/**
 * Where a new control comes from: Angular Material, themed by
 * `@lifekit-hq/tokens/material-bridge.css` with no `mat.theme()`. Switch theme and design in the
 * toolbar; the controls follow.
 */
export const Controls: Story = {
  render: () => ({template: '<cmn-story-material />'}),
};
