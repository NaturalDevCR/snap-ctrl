import { computed } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useSnapcastStore, type Group } from "@/stores/snapcast";
import { confirmMute } from "@/utils/confirm-mute";

export function useVisibleZoneMute(zones: () => Group[]) {
  const auth = useAuthStore();
  const snapcast = useSnapcastStore();
  const canAdjustVolume = computed(() =>
    auth.hasFeaturePermission("canAdjustVolumes"),
  );
  const allMuted = computed(
    () => zones().length > 0 && zones().every((zone) => zone.muted),
  );

  async function toggleMuteAll() {
    if (!canAdjustVolume.value || zones().length === 0) return;
    const mute = !allMuted.value;
    const host = snapcast.host;
    const ids = new Set(zones().map((zone) => zone.id));
    if (
      mute &&
      !(await confirmMute("Mute all {count} visible zones?", {
        count: ids.size,
      }))
    ) {
      return;
    }
    if (!canAdjustVolume.value || snapcast.host !== host) return;
    for (const zone of zones()) {
      if (ids.has(zone.id) && zone.muted !== mute)
        snapcast.setGroupMute(zone.id, mute);
    }
  }

  return { canAdjustVolume, allMuted, toggleMuteAll };
}
