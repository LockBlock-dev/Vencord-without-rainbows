/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CompletionRequest, CompletionResult, ModelInfo, ModelListResult } from "./types";

const MODELS_TIMEOUT = 10_000;

function getUrl(baseUrl: string, path: string) {
    return `${baseUrl.trim().replace(/\/+$/, "")}${path}`;
}

function getHeaders(apiToken: string) {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (apiToken) headers.Authorization = `Bearer ${apiToken}`;
    return headers;
}

function describeError(status: number, body: string) {
    const fallback = `HTTP ${status}: ${body.slice(0, 200)}`;

    try {
        const { error } = JSON.parse(body);
        if (typeof error === "string") return `HTTP ${status}: ${error}`;
        if (error?.message) return `HTTP ${status}: ${error.message}`;
        return fallback;
    } catch {
        return fallback;
    }
}

function describeException(e: unknown) {
    if (!(e instanceof Error)) return String(e);

    // Node's fetch buries connection errors like ECONNREFUSED in the cause
    const { cause } = e as { cause?: { message?: string; }; };
    return cause?.message ? `${e.message}: ${cause.message}` : e.message;
}

export async function requestCompletion(request: CompletionRequest): Promise<CompletionResult> {
    const body: Record<string, unknown> = {
        model: request.model,
        messages: [
            { role: "system", content: request.systemPrompt },
            { role: "user", content: request.transcript }
        ],
        temperature: request.temperature,
        stream: false
    };

    if (request.maxTokens > 0) body.max_tokens = request.maxTokens;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), request.timeoutMs);

    try {
        const res = await fetch(getUrl(request.baseUrl, "/chat/completions"), {
            method: "POST",
            headers: getHeaders(request.apiToken),
            body: JSON.stringify(body),
            signal: controller.signal
        });
        const text = await res.text();

        if (!res.ok) return { ok: false, error: describeError(res.status, text) };

        let data: any;
        try {
            data = JSON.parse(text);
        } catch {
            return { ok: false, error: `The endpoint did not return JSON: ${text.slice(0, 200)}` };
        }

        const choice = data?.choices?.[0];
        const content = choice?.message?.content;
        if (typeof content !== "string" || !content.trim()) {
            // Reasoning models spend the whole budget on reasoning_content and send an empty answer
            if (choice?.finish_reason === "length")
                return { ok: false, error: "The model ran out of tokens before answering. Raise Max tokens in the plugin settings" };

            return { ok: false, error: "The endpoint returned an empty completion" };
        }

        return { ok: true, content: content.trim() };
    } catch (e) {
        const error = controller.signal.aborted
            ? `The request timed out after ${request.timeoutMs / 1000}s`
            : describeException(e);

        return { ok: false, error };
    } finally {
        clearTimeout(timeout);
    }
}

export async function requestModels(baseUrl: string, apiToken: string): Promise<ModelListResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), MODELS_TIMEOUT);

    try {
        const res = await fetch(getUrl(baseUrl, "/models"), {
            headers: getHeaders(apiToken),
            signal: controller.signal
        });
        const text = await res.text();

        if (!res.ok) return { ok: false, error: describeError(res.status, text) };

        let data: any;
        try {
            data = JSON.parse(text);
        } catch {
            return { ok: false, error: `The endpoint did not return JSON: ${text.slice(0, 200)}` };
        }

        const models: ModelInfo[] = (Array.isArray(data?.data) ? data.data : [])
            .filter((model: any) => typeof model?.id === "string")
            .map((model: any) => ({ id: model.id, loaded: model.status?.value === "loaded" }));

        return { ok: true, models };
    } catch (e) {
        const error = controller.signal.aborted
            ? `The request timed out after ${MODELS_TIMEOUT / 1000}s`
            : describeException(e);

        return { ok: false, error };
    } finally {
        clearTimeout(timeout);
    }
}
