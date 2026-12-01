import {ipcRenderer} from "../typed-ipc-renderer.ts";

let origin: string;

export type NotificationData = {
  close: () => void;
  title: string;
  dir: NotificationDirection;
  lang: string;
  body: string;
  tag: string;
  icon: string;
  data: unknown;
};

export function newNotification(
  title: string,
  options: NotificationOptions,
  dispatch: (type: string, eventInit: EventInit) => boolean,
): NotificationData {
  if (origin === undefined) {
    origin = location.origin;
  }

  const scopedOptions: NotificationOptions = {
    ...options,
    silent: true,
  };
  if (options.tag !== undefined && options.tag !== "") {
    scopedOptions.tag = `${origin}:${options.tag}`;
  } else if (options.tag === undefined) {
    scopedOptions.tag = origin;
  }

  const originalTag = options.tag;
  const notification = new Notification(title, scopedOptions);

  for (const type of ["click", "close", "error", "show"]) {
    notification.addEventListener(type, (event) => {
      if (type === "click") {
        ipcRenderer.send("focus-this-webview");
      }

      if (!dispatch(type, event)) {
        event.preventDefault();
      }
    });
  }

  return {
    close() {
      notification.close();
    },
    title: notification.title,
    dir: notification.dir,
    lang: notification.lang,
    body: notification.body,
    tag: originalTag ?? notification.tag,
    icon: notification.icon,
    data: notification.data,
  };
}
