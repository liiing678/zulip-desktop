import {dialog} from "@electron/remote";

import {html} from "../../../../common/html.ts";
import Logger from "../../../../common/logger-util.ts";
import * as Messages from "../../../../common/messages.ts";
import {t} from "../../../../common/translation-util.ts";
import type {ServerConfig} from "../../../../common/types.ts";
import {generateNodeFromHtml} from "../../components/base.ts";
import {ipcRenderer} from "../../typed-ipc-renderer.ts";
import * as DomainUtil from "../../utils/domain-util.ts";

type ServerInfoFormProperties = {
  $root: Element;
  server: ServerConfig;
  index: number;
  onChange: () => void;
};

const logger = new Logger({file: "server-info-form.log"});

export function initServerInfoForm(properties: ServerInfoFormProperties): void {
  const $serverInfoForm = generateNodeFromHtml(html`
    <div class="settings-card">
      <div class="server-info-left">
        <img
          class="server-info-icon"
          src="${DomainUtil.iconAsUrl(properties.server.icon)}"
        />
        <div class="server-info-row">
          <span class="server-info-alias">${properties.server.alias}</span>
          <i class="material-icons open-tab-button">open_in_new</i>
        </div>
      </div>
      <div class="server-info-right">
        <div class="server-info-row server-url">
          <span class="server-url-info" title="${properties.server.url}"
            >${properties.server.url}</span
          >
        </div>
        <div class="server-info-row">
          <div class="action red server-delete-action">
            <span>${t.__("Disconnect")}</span>
          </div>
        </div>
      </div>
    </div>
  `);
  const $serverInfoAlias = $serverInfoForm.querySelector(".server-info-alias")!;
  const $serverIcon = $serverInfoForm.querySelector(".server-info-icon")!;
  const $deleteServerButton = $serverInfoForm.querySelector(
    ".server-delete-action",
  )!;
  const $openServerButton = $serverInfoForm.querySelector(".open-tab-button")!;
  properties.$root.append($serverInfoForm);

  $deleteServerButton.addEventListener("click", () => {
    (async () => {
      const {response} = await dialog.showMessageBox({
        type: "warning",
        buttons: [t.__("Yes"), t.__("No")],
        defaultId: 0,
        message: t.__("Are you sure you want to disconnect this organization?"),
      });
      if (response === 0) {
        if (DomainUtil.removeDomain(properties.index)) {
          ipcRenderer.send("reload-full-app");
        } else {
          const {title, content} = Messages.orgRemovalError(
            DomainUtil.getDomain(properties.index).url,
          );
          dialog.showErrorBox(title, content);
        }
      }
    })();
  });

  $openServerButton.addEventListener("click", () => {
    ipcRenderer.send("forward-message", "switch-server-tab", properties.index);
  });

  $serverInfoAlias.addEventListener("click", () => {
    ipcRenderer.send("forward-message", "switch-server-tab", properties.index);
  });

  $serverIcon.addEventListener("click", () => {
    ipcRenderer.send("forward-message", "switch-server-tab", properties.index);
  });

  initUrlEditing($serverInfoForm, properties);
}

function initUrlEditing(
  $serverInfoForm: HTMLElement,
  properties: ServerInfoFormProperties,
): void {
  const $serverUrlInfo = $serverInfoForm.querySelector(".server-url-info")!;
  const $serverInfoRow = $serverInfoForm.querySelector(".server-url")!;

  $serverUrlInfo.addEventListener("click", () => {
    if ($serverInfoRow.querySelector(".server-url-edit-form")) {
      return;
    }

    $serverUrlInfo.style.display = "none";

    const $editForm = generateNodeFromHtml(html`
      <div class="server-url-edit-form">
        <input
          class="server-url-edit-input"
          type="text"
          value="${properties.server.url}"
        />
        <button class="server-url-save-button">
          <i class="material-icons">check</i>
        </button>
        <button class="server-url-cancel-button">
          <i class="material-icons">close</i>
        </button>
      </div>
    `);
    $serverInfoRow.append($editForm);

    const $input: HTMLInputElement =
      $editForm.querySelector(".server-url-edit-input")!;
    const $saveBtn: HTMLButtonElement =
      $editForm.querySelector(".server-url-save-button")!;
    const $cancelBtn: HTMLButtonElement =
      $editForm.querySelector(".server-url-cancel-button")!;

    $input.focus();
    $input.select();

    const cancelEditing = () => {
      $editForm.remove();
      $serverUrlInfo.style.display = "";
    };

    $cancelBtn.addEventListener("click", cancelEditing);

    $input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        cancelEditing();
      } else if (event.key === "Enter") {
        void submitUrlChange();
      }
    });

    $saveBtn.addEventListener("click", () => {
      void submitUrlChange();
    });

    async function submitUrlChange(): Promise<void> {
      const newUrl = $input.value.trim();
      const oldUrl = properties.server.url;

      if (newUrl === oldUrl) {
        cancelEditing();
        return;
      }

      if (newUrl.length === 0) {
        return;
      }

      const formattedNewUrl = DomainUtil.formatUrl(newUrl);
      if (formattedNewUrl === oldUrl) {
        cancelEditing();
        return;
      }

      if (DomainUtil.duplicateDomain(formattedNewUrl)) {
        await dialog.showMessageBox({
          type: "error",
          message: t.__("This server has been added."),
          buttons: [t.__("OK")],
        });
        return;
      }

      $saveBtn.disabled = true;
      $cancelBtn.disabled = true;
      $input.disabled = true;

      try {
        await DomainUtil.checkDomain(formattedNewUrl, true);
        const oldOrigin = new URL(oldUrl).origin;
        DomainUtil.updateDomainUrl(properties.index, formattedNewUrl);

        ipcRenderer.send("clear-session-data", oldOrigin);
        ipcRenderer.send("reload-full-app");
      } catch (error: unknown) {
        logger.error("Failed to update server URL:", error);
        await dialog.showMessageBox({
          type: "error",
          message:
            error instanceof Error ? error.message : t.__("Unknown error"),
          buttons: [t.__("OK")],
        });
        $saveBtn.disabled = false;
        $cancelBtn.disabled = false;
        $input.disabled = false;
      }
    }
  });
}
