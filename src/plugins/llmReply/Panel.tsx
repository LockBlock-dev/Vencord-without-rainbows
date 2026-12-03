/*
 * Vencord without rainbows, a Discord client mod
 * Copyright (c) 2024 LockBlock-dev and contributors
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Paragraph } from "@components/Paragraph";
import { classNameFactory } from "@utils/css";
import { insertTextIntoChatInputBox } from "@utils/discord";
import { Logger } from "@utils/Logger";
import { Select, SelectedChannelStore, showToast, TextArea, useEffect, useState } from "@webpack/common";

import { complete, listModels } from "./api";
import { buildTranscript } from "./prompt";
import { settings } from "./settings";
import { ModelInfo } from "./types";

const logger = new Logger("LLMReply");
const cl = classNameFactory("vc-llmreply-");

const MAX_MESSAGES = 200;
const MAX_REPLY_LENGTH = 2000;

interface PanelProps {
    closePopout(): void;
}

export function Panel({ closePopout }: PanelProps) {
    const [count, setCount] = useState(String(settings.store.defaultMessageCount));
    const [hint, setHint] = useState("");
    const [model, setModel] = useState(settings.store.model);
    const [models, setModels] = useState<ModelInfo[]>([]);
    const [modelError, setModelError] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function refreshModels() {
        setModelError("");

        const result = await listModels(settings.store.baseUrl, settings.store.apiToken);
        if (!result.ok) {
            setModels([]);
            setModelError(result.error);
            return;
        }

        setModels(result.models);
    }

    useEffect(() => {
        refreshModels();
    }, []);

    async function generate() {
        setError("");

        const messageCount = Math.min(MAX_MESSAGES, Math.max(1, parseInt(count, 10) || settings.store.defaultMessageCount));
        const transcript = buildTranscript(SelectedChannelStore.getChannelId(), {
            count: messageCount,
            includeBots: settings.store.includeBots,
            includeAttachments: settings.store.includeAttachments,
            hint
        });

        if (!transcript) {
            setError("There are no messages to send from this channel.");
            return;
        }

        const modelId = model || models[0]?.id;
        if (!modelId) {
            setError("No model selected. Pick one below or set one in the plugin settings.");
            return;
        }

        setBusy(true);

        try {
            const result = await complete({
                baseUrl: settings.store.baseUrl,
                apiToken: settings.store.apiToken,
                model: modelId,
                systemPrompt: settings.store.systemPrompt,
                transcript,
                temperature: settings.store.temperature,
                maxTokens: settings.store.maxTokens,
                timeoutMs: settings.store.requestTimeout * 1000
            });

            if (!result.ok) {
                setError(result.error);
                logger.error("Failed to draft a reply", result.error);
                return;
            }

            insertTextIntoChatInputBox(result.content);

            if (result.content.length > MAX_REPLY_LENGTH) {
                showToast({ text: `The draft is longer than Discord's ${MAX_REPLY_LENGTH} character limit`, variant: "critical" });
            }

            closePopout();
        } catch (e) {
            setError(String(e));
            logger.error("Failed to draft a reply", e);
        } finally {
            setBusy(false);
        }
    }

    const modelOptions = models.map(m => ({
        label: m.loaded ? `${m.id} (loaded)` : m.id,
        value: m.id
    }));

    return (
        <Card className={cl("panel")}>
            <div className={cl("row")}>
                <input
                    className={cl("count")}
                    type="number"
                    min={1}
                    max={MAX_MESSAGES}
                    value={count}
                    onChange={e => setCount(e.currentTarget.value)}
                    aria-label="How many recent messages to send"
                />
                <Select
                    className={cl("model")}
                    placeholder={models.length ? "Select a model" : "No models found"}
                    options={modelOptions}
                    select={setModel}
                    isSelected={value => value === (model || models[0]?.id)}
                    serialize={String}
                    closeOnSelect
                />
            </div>

            <TextArea
                value={hint}
                onChange={setHint}
                placeholder="Optional hint, e.g. answer in French and keep it short"
                aria-label="Hint for the model"
                maxLength={1000}
            />

            {modelError && <Paragraph className={cl("note")}>Could not list models: {modelError}</Paragraph>}
            {error && <Paragraph className={cl("error")}>{error}</Paragraph>}

            <div className={cl("footer")}>
                <Button size="small" disabled={busy} onClick={generate}>
                    {busy ? "Generating…" : "Generate"}
                </Button>
                <Button size="small" variant="secondary" disabled={busy} onClick={refreshModels}>
                    Refresh models
                </Button>
            </div>

            <Paragraph className={cl("endpoint")}>{settings.store.baseUrl}</Paragraph>
        </Card>
    );
}
