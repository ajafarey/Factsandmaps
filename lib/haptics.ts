/**
 * Tactile haptic feedback wrapper.
 * Uses native @capacitor/haptics on iOS / Android and gracefully degrades
 * to Navigator.vibrate on supported mobile browsers.
 */

export async function triggerHaptic(
  kind: "light" | "medium" | "success" | "warning" = "light"
): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Haptics, ImpactStyle, NotificationType } = await import(
        "@capacitor/haptics"
      );
      if (kind === "success") {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (kind === "warning") {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (kind === "medium") {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
      return;
    }
  } catch {
    // Web fallback below
  }

  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      const pattern =
        kind === "success"
          ? [18, 40, 24]
          : kind === "medium"
            ? 20
            : kind === "warning"
              ? [30, 30]
              : 10;
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on browsers that disallow vibrate
  }
}
