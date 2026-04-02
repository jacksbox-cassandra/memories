/**
 * Persistent Selection Store
 *
 * This service maintains selection state across view transitions
 * (timeline <-> viewer). Selections are stored in memory and optionally
 * synced with the UI state.
 */

import type { IPhoto } from '@typings';
import * as utils from './utils';

interface IStoredPhoto {
  fileid: number;
  key: string;
  dayid: number;
  etag?: string;
  basename?: string;
}

class SelectionStore {
  /** Currently selected photo keys */
  private selectedKeys = new Set<string>();

  /** Map of key -> photo data for reconstruction */
  private photoData = new Map<string, IStoredPhoto>();

  /** Callabcks for selection changes */
  private listeners: Array<(selectedKeys: Set<string>) => void> = [];

  /** Initialize from persistent storage if available */
  public init(): void {
    // Check if we have a session-stored selection
    // This allows selections to survive page refreshes within the same session
    try {
      const stored = sessionStorage.getItem('memories_selected_keys');
      if (stored) {
        const keys = JSON.parse(stored) as string[];
        keys.forEach((k) => this.selectedKeys.add(k));
      }
      const data = sessionStorage.getItem('memories_selected_data');
      if (data) {
        const parsed = JSON.parse(data) as IStoredPhoto[];
        parsed.forEach((p) => this.photoData.set(p.key, p));
      }
    } catch (e) {
      // Session storage might be disabled
      console.warn('[SelectionStore] Could not read from session storage', e);
    }
  }

  /** Persist current state to session storage */
  private persist(): void {
    try {
      sessionStorage.setItem('memories_selected_keys', JSON.stringify(Array.from(this.selectedKeys)));
      sessionStorage.setItem(
        'memories_selected_data',
        JSON.stringify(Array.from(this.photoData.values()))
      );
    } catch (e) {
      // Session storage might be disabled or full
    }
  }

  /** Add a photo to the selection */
  public select(photo: IPhoto): void {
    if (!photo.key) return;

    this.selectedKeys.add(photo.key);
    this.photoData.set(photo.key, this.extractPhotoData(photo));

    this.persist();
    this.notify();
  }

  /** Remove a photo from the selection */
  public deselect(photo: IPhoto): void {
    if (!photo.key) return;

    this.selectedKeys.delete(photo.key);
    this.photoData.delete(photo.key);

    this.persist();
    this.notify();
  }

  /** Toggle selection state of a photo */
  public toggle(photo: IPhoto): boolean {
    if (this.isSelected(photo)) {
      this.deselect(photo);
      return false;
    } else {
      this.select(photo);
      return true;
    }
  }

  /** Check if a photo is selected */
  public isSelected(photo: IPhoto): boolean {
    return photo.key ? this.selectedKeys.has(photo.key) : false;
  }

  /** Check if a key is selected */
  public isKeySelected(key: string): boolean {
    return this.selectedKeys.has(key);
  }

  /** Get all selected keys */
  public getSelectedKeys(): string[] {
    return Array.from(this.selectedKeys);
  }

  /** Get photo data for a key */
  public getPhotoData(key: string): IStoredPhoto | undefined {
    return this.photoData.get(key);
  }

  /** Get count of selected photos */
  public get count(): number {
    return this.selectedKeys.size;
  }

  /** Clear all selections */
  public clear(): void {
    this.selectedKeys.clear();
    this.photoData.clear();
    this.persist();
    this.notify();
  }

  /** Check if any photos are selected */
  public get isEmpty(): boolean {
    return this.selectedKeys.size === 0;
  }

  /** Add a listener for selection changes */
  public addListener(callback: (selectedKeys: Set<string>) => void): void {
    this.listeners.push(callback);
  }

  /** Remove a listener */
  public removeListener(callback: (selectedKeys: Set<string>) => void): void {
    const idx = this.listeners.indexOf(callback);
    if (idx !== -1) {
      this.listeners.splice(idx, 1);
    }
  }

  /** Notify all listeners of changes */
  private notify(): void {
    this.listeners.forEach((cb) => cb(this.selectedKeys));
  }

  /** Sync selection state with a photo object (restore flag) */
  public syncPhoto(photo: IPhoto): boolean {
    if (!photo.key) return false;

    const isSelected = this.selectedKeys.has(photo.key);
    if (isSelected) {
      // Update stored data
      this.photoData.set(photo.key, this.extractPhotoData(photo));
      // Emit event to sync with UI
      utils.bus.emit('memories:selection:sync', photo);
    }
    return isSelected;
  }

  /** Extract storable data from a photo */
  private extractPhotoData(photo: IPhoto): IStoredPhoto {
    return {
      fileid: photo.fileid,
      key: photo.key!,
      dayid: photo.dayid,
      etag: photo.etag,
      basename: photo.basename,
    };
  }

  /** Apply stored selections to a list of photos (e.g., when reloading timeline) */
  public applyToPhotos(photos: IPhoto[]): void {
    let changed = false;
    for (const photo of photos) {
      if (photo.key && this.selectedKeys.has(photo.key)) {
        photo.flag |= utils.constants.FLAG_SELECTED;
        changed = true;
      }
    }
    if (changed) {
      this.notify();
    }
  }

  /** Clear session storage on logout */
  public clearStorage(): void {
    try {
      sessionStorage.removeItem('memories_selected_keys');
      sessionStorage.removeItem('memories_selected_data');
    } catch (e) {
      // Ignore
    }
  }
}

// Export singleton instance
export default new SelectionStore();
