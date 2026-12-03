/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import { classNameFactory } from "@utils/css";
import { IconComponent } from "@utils/types";
import { PermissionsBits, PermissionStore, Popout, useRef, useState } from "@webpack/common";

import { Panel } from "./Panel";

const cl = classNameFactory("vc-llmreply-");

export const LLMReplyButton: ChatBarButtonFactory = ({ channel, disabled, isMainChat }) => {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLSpanElement>(null);

    if (!isMainChat || disabled) return null;
    if (channel.guild_id && !PermissionStore.can(PermissionsBits.SEND_MESSAGES, channel)) return null;

    return (
        <Popout
            position="top"
            align="left"
            shouldShow={open}
            onRequestClose={() => setOpen(false)}
            targetElementRef={triggerRef}
            renderPopout={({ closePopout }) => <Panel closePopout={closePopout} />}
        >
            {() => (
                <span ref={triggerRef} className={cl("trigger")}>
                    <ChatBarButton
                        tooltip="Draft a reply with a local LLM"
                        onClick={() => setOpen(shown => !shown)}
                        buttonProps={{
                            "aria-haspopup": "dialog",
                            "aria-label": "Draft a reply with a local LLM"
                        }}
                    >
                        <LLMReplyIcon />
                    </ChatBarButton>
                </span>
            )}
        </Popout>
    );
};

export const LLMReplyIcon: IconComponent = ({ height = 20, width = 20, className }) => (
    <svg
        className={className}
        fill="currentColor"
        height={height}
        width={width}
        viewBox="0 0 24 24"
    >
        <path d="M11 2.5l1.9 4.9 4.9 1.9-4.9 1.9L11 16.1l-1.9-4.9L4.2 9.3l4.9-1.9z" />
        <path d="M18.2 14.4l.95 2.45 2.45.95-2.45.95-.95 2.45-.95-2.45-2.45-.95 2.45-.95z" />
    </svg>
);
