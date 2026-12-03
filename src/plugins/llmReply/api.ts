/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { PluginNative } from "@utils/types";

import { requestCompletion, requestModels } from "./request";
import { CompletionRequest, CompletionResult, ModelListResult } from "./types";

// The request has to run outside the renderer, otherwise Discord's CSP and CORS rules block it
const Native = !IS_WEB && (VencordNative.pluginHelpers.LLMReply as PluginNative<typeof import("./native")>);

export function complete(request: CompletionRequest): Promise<CompletionResult> {
    return Native ? Native.chatCompletion(request) : requestCompletion(request);
}

export function listModels(baseUrl: string, apiToken: string): Promise<ModelListResult> {
    return Native ? Native.listModels(baseUrl, apiToken) : requestModels(baseUrl, apiToken);
}
