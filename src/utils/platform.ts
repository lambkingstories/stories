/**
 * `true` in the iOS App Store build. Only that build offers a voluntary tip,
 * through in-app purchase (App Review Guideline 3.1.1). No build links to a
 * payment outside the stores (3.1.1(a), and the payments policy of Google).
 *
 * `ios-build.yml` and `pnpm tauri:build-ios` set VITE_APP_PLATFORM=ios. The
 * user-agent check covers a local iOS build that forgot it; iPadOS WebViews
 * report "Macintosh", hence the touch-point test. Kept free of app imports so
 * `openExternal` can read it without dragging the user store along.
 */
export const isIOS: boolean = import.meta.env.VITE_APP_PLATFORM === 'ios' || (
  import.meta.env.VITE_APP_NATIVE === 'true' && typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  )
)
