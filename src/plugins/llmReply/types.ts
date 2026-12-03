/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export interface CompletionRequest {
    baseUrl: string;
    apiToken: string;
    model: string;
    systemPrompt: string;
    transcript: string;
    temperature: number;
    maxTokens: number;
    timeoutMs: number;
}

export type CompletionResult =
    | { ok: true; content: string; }
    | { ok: false; error: string; };

export interface ModelInfo {
    id: string;
    loaded: boolean;
}

export type ModelListResult =
    | { ok: true; models: ModelInfo[]; }
    | { ok: false; error: string; };
