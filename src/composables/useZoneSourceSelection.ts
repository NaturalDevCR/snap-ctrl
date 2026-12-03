import { useAuthStore } from "@/stores/auth";
import { useSnapcastStore, type Group } from "@/stores/snapcast";
import { confirmSourceChange } from "@/utils/confirm-source";
import { getStreamName } from "@/utils/stream-name";

export function useZoneSourceSelection() {
  const auth = useAuthStore();
  const snapcast = useSnapcastStore();

  async function selectSource(
    group: Group,
    streamId: string,
    zoneName: string,
    isTargetAvailable?: () => boolean,
  ) {
    const groupId = group.id;
    const host = snapcast.host;
    const canRoute = () =>
      auth.hasFeaturePermission("canSelectStream") &&
      auth.isEntityAllowed("group", groupId) &&
      auth.isEntityAllowed("source", streamId) &&
      (isTargetAvailable?.() ?? true);

    if (group.stream_id === streamId || !canRoute()) return;
    const source = snapcast.streams.find((stream) => stream.id === streamId);
    if (!source || !(await confirmSourceChange(zoneName, getStreamName(source)))) {
      return;
    }

    const current = snapcast.groups.find((zone) => zone.id === groupId);
    if (
      snapcast.host === host &&
      current &&
      current.stream_id !== streamId &&
      snapcast.streams.some((stream) => stream.id === streamId) &&
      canRoute()
    ) {
      await snapcast.setGroupStream(groupId, streamId);
    }
  }

  return { selectSource };
}
