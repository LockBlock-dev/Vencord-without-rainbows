/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { makeRange, OptionType } from "@utils/types";

export const settings = definePluginSettings({
    baseUrl: {
        description: "Base URL of the OpenAI compatible endpoint",
        type: OptionType.STRING,
        default: "http://127.0.0.1:8888/v1",
        placeholder: "http://127.0.0.1:8888/v1"
    },
    apiToken: {
        description: "Bearer token sent with every request. Leave empty to send no Authorization header",
        type: OptionType.STRING,
        default: "",
        placeholder: "Optional"
    },
    model: {
        description: "Model to use. Leave empty to use the first model the endpoint reports",
        type: OptionType.STRING,
        default: "",
        placeholder: "unsloth/Qwen3.5-9B-MTP-GGUF"
    },
    systemPrompt: {
        description: "System prompt sent before the transcript",
        type: OptionType.STRING,
        multiline: true,
        default: "You draft chat messages. Reply with the message text only, without quotes, markdown fences or explanations."
    },
    temperature: {
        description: "Sampling temperature",
        type: OptionType.SLIDER,
        markers: makeRange(0, 2, 0.1),
        default: 0.7,
        stickToMarkers: true
    },
    maxTokens: {
        description: "Maximum amount of tokens to generate. 0 lets the endpoint decide, which is often too low for reasoning models",
        type: OptionType.NUMBER,
        default: 4096,
        min: 0
    },
    defaultMessageCount: {
        description: "How many of the most recent messages to send by default",
        type: OptionType.NUMBER,
        default: 25,
        min: 1,
        max: 200
    },
    includeBots: {
        description: "Include bot messages in the transcript",
        type: OptionType.BOOLEAN,
        default: false
    },
    includeAttachments: {
        description: "Include attachment names, types and sizes in the transcript",
        type: OptionType.BOOLEAN,
        default: true
    },
    requestTimeout: {
        description: "Request timeout in seconds",
        type: OptionType.NUMBER,
        default: 120,
        min: 5
    }
}, {
    baseUrl: {
        isValid: value => {
            try {
                new URL(value);
                return true;
            } catch {
                return "Must be a valid URL, e.g. http://127.0.0.1:8888/v1";
            }
        }
    }
});
