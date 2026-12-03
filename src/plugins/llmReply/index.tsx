/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import "./styles.css";

import { Devs } from "@utils/constants";
import definePlugin from "@utils/types";

import { LLMReplyButton, LLMReplyIcon } from "./Button";
import { settings } from "./settings";

export default definePlugin({
    name: "LLMReply",
    description: "Drafts a reply to the recent messages of the current channel with a local OpenAI compatible LLM and puts it in your chat bar",
    authors: [Devs.LockBlock],
    tags: ["Chat", "Utility"],

    settings,

    chatBarButton: {
        icon: LLMReplyIcon,
        render: LLMReplyButton
    }
});
