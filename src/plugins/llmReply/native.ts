/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

import { requestCompletion, requestModels } from "./request";
import { CompletionRequest } from "./types";

export function chatCompletion(_: IpcMainInvokeEvent, request: CompletionRequest) {
    return requestCompletion(request);
}

export function listModels(_: IpcMainInvokeEvent, baseUrl: string, apiToken: string) {
    return requestModels(baseUrl, apiToken);
}
