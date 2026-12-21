import type { MaterialIconName } from '../components/MaterialIcon';

/** The dashboard tabs, the sidebar pills and the workspace state share these three ids. Music lives in the Bio tab. */
export type WorkspaceId = 'bio' | 'work' | 'links';

/** One list drives both the tab strip in App and the sidebar pills in ShellBar. */
export const TABS: { id: WorkspaceId; icon: MaterialIconName; label: string }[] = [
  { id: 'bio', icon: 'person', label: 'Bio' },
  { id: 'work', icon: 'grid_view', label: 'Work' },
  { id: 'links', icon: 'alternate_email', label: 'Links' },
];
