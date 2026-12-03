/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Message, User } from "@vencord/discord-types";
import { ChannelStore, GuildStore, MessageStore, MessageTypeSets, PendingReplyStore, UserStore } from "@webpack/common";

export interface TranscriptOptions {
    count: number;
    includeBots: boolean;
    includeAttachments: boolean;
    hint: string;
}

const REPLY_MARKER = "    <-- replying to this message";

const pad = (value: number) => String(value).padStart(2, "0");

function isSameMessage(a: Message, b: Message | undefined) {
    if (!b) return false;
    return a === b || (a.id != null && a.id === b.id);
}

function formatTimestamp(timestamp: Date) {
    if (Number.isNaN(timestamp.getTime())) return "unknown time";

    return `${timestamp.getFullYear()}-${pad(timestamp.getMonth() + 1)}-${pad(timestamp.getDate())}`
        + ` ${pad(timestamp.getHours())}:${pad(timestamp.getMinutes())}`;
}

function getDisplayName(user: User | undefined) {
    return user?.globalName || user?.username || "unknown";
}

function formatSize(bytes: number) {
    return bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatContent(message: Message, includeAttachments: boolean) {
    const content = message.content
        .replace(/<@!?(\d+)>/g, (_, id: string) => `@${UserStore.getUser(id)?.username ?? "unknown"}`)
        .replace(/<#(\d+)>/g, (_, id: string) => `#${ChannelStore.getChannel(id)?.name ?? "unknown-channel"}`)
        .replace(/<a?:(\w+):\d+>/g, ":$1:")
        .trim();

    const attachments = includeAttachments
        ? message.attachments
            .map(a => `[attachment: ${a.filename}${a.content_type ? ` (${a.content_type})` : ""}, ${formatSize(a.size)}]`)
            .join(" ")
        : "";

    const embed = message.embeds[0]?.rawTitle ? `[embed: ${message.embeds[0].rawTitle}]` : "";

    return [content, attachments, embed].filter(Boolean).join(" ");
}

function formatMessage(message: Message, currentUserId: string, includeAttachments: boolean) {
    const content = formatContent(message, includeAttachments);
    return `[${formatTimestamp(new Date(message.timestamp))}] ${formatAuthor(message, currentUserId)}: ${content}`;
}

function formatAuthor(message: Message, currentUserId: string) {
    const name = message.nick || getDisplayName(message.author);
    const bot = message.author.bot ? " [bot]" : "";
    const you = message.author.id === currentUserId ? " (you)" : "";

    return name + bot + you;
}

export function buildTranscript(channelId: string, options: TranscriptOptions): string | null {
    const channel = ChannelStore.getChannel(channelId);
    if (!channel) return null;

    const currentUser = UserStore.getCurrentUser();

    const messages = MessageStore.getMessages(channelId)._array
        .filter(m => !m.deleted && MessageTypeSets.REPLYABLE.has(m.type))
        .filter(m => options.includeBots || !m.author.bot)
        .map(m => ({ message: m, content: formatContent(m, options.includeAttachments) }))
        .filter(({ content }) => content)
        .slice(-options.count);

    if (!messages.length) return null;

    const guild = channel.guild_id ? GuildStore.getGuild(channel.guild_id) : undefined;
    const channelLabel = channel.isPrivate() ? "a direct message" : `#${channel.name}`;
    const header = `Channel: ${channelLabel}${guild ? ` (server: ${guild.name})` : ""}`;
    const name = getDisplayName(currentUser);
    const replyTarget = PendingReplyStore.getPendingReply(channelId)?.message;

    const lines = messages.map(({ message }) => {
        const line = formatMessage(message, currentUser.id, options.includeAttachments);
        return isSameMessage(message, replyTarget) ? line + REPLY_MARKER : line;
    });

    // Kept right before the instruction: models weight the end of the prompt the most,
    // and a reply target is often not the newest message
    const replyBlock = replyTarget
        ? `You are replying to this message:\n${formatMessage(replyTarget, currentUser.id, options.includeAttachments)}\n\n`
        : "";
    const task = replyTarget
        ? `Write the message ${name} would send in reply to the message quoted above.`
        + " Answer that message and its topic, not the newest message in the transcript."
        : `Write the next message ${name} would send.`;
    const outro = `${task} Reply with the message text only, without quotes or explanations.`;
    const hint = options.hint.trim() ? `\n\nHint: ${options.hint.trim()}` : "";

    return `${header}\nYou are ${name}.\n\n${lines.join("\n")}\n\n${replyBlock}${outro}${hint}`;
}
