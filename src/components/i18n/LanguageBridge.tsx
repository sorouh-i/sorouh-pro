"use client";

import { useEffect, useRef } from "react";
import { usePreferences } from "@/lib/preferences-context";
import { translateUiText } from "@/lib/translations";

const TEXT_TAGS_TO_SKIP = new Set([
  "SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT",
  "CODE", "PRE", "KBD", "SAMP",
]);
const TRANSLATABLE_ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"] as const;

/**
 * Applies exact, curated UI phrase translations after hydration. Unknown strings
 * and user-entered content remain untouched. No application state, financial
 * values, API payloads, or event handlers are modified.
 */
export function LanguageBridge() {
  const { language } = usePreferences();
  const languageRef = useRef(language);
  const textOriginals = useRef(new WeakMap<Text, { original: string; translated: string }>());
  const attributeOriginals = useRef(new WeakMap<Element, Map<string, { original: string; translated: string }>>());
  const scanRef = useRef<(root: Node) => void>(() => undefined);

  useEffect(() => {
    languageRef.current = language;
    if (document.body) scanRef.current(document.body);
  }, [language]);

  useEffect(() => {
    let disposed = false;

    const isExcluded = (node: Node): boolean => {
      let element = node.nodeType === Node.ELEMENT_NODE
        ? (node as Element)
        : node.parentElement;
      while (element) {
        if (
          TEXT_TAGS_TO_SKIP.has(element.tagName) ||
          element.hasAttribute("data-no-translate") ||
          element.getAttribute("translate") === "no" ||
          (element instanceof HTMLElement && element.isContentEditable) ||
          element.classList.contains("notranslate")
        ) return true;
        element = element.parentElement;
      }
      return false;
    };

    const processText = (node: Text) => {
      if (isExcluded(node)) return;
      const originals = textOriginals.current;
      const current = node.nodeValue ?? "";
      let state = originals.get(node);
      if (!state) {
        state = { original: current, translated: current };
        originals.set(node, state);
      } else if (current !== state.translated && current !== state.original) {
        // React has rendered a new source string into a reused text node.
        state.original = current;
      }
      const next = languageRef.current === "en" ? translateUiText(state.original) : state.original;
      state.translated = next;
      if (current !== next) node.nodeValue = next;
    };

    const processElement = (element: Element) => {
      if (isExcluded(element)) return;
      const allOriginals = attributeOriginals.current;
      let originals = allOriginals.get(element);
      if (!originals) {
        originals = new Map<string, { original: string; translated: string }>();
        allOriginals.set(element, originals);
      }
      for (const attribute of TRANSLATABLE_ATTRIBUTES) {
        const current = element.getAttribute(attribute);
        if (current === null) continue;
        let state = originals.get(attribute);
        if (!state) {
          state = { original: current, translated: current };
          originals.set(attribute, state);
        } else if (current !== state.translated && current !== state.original) {
          state.original = current;
        }
        const next = languageRef.current === "en" ? translateUiText(state.original) : state.original;
        state.translated = next;
        if (current !== next) element.setAttribute(attribute, next);
      }
    };

    const scan = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        processText(root as Text);
        return;
      }
      if (root.nodeType === Node.ELEMENT_NODE) processElement(root as Element);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let current: Node | null;
      while ((current = walker.nextNode())) {
        if (current.nodeType === Node.TEXT_NODE) processText(current as Text);
        else if (current.nodeType === Node.ELEMENT_NODE) processElement(current as Element);
      }
    };

    scanRef.current = scan;
    if (document.body) scan(document.body);

    const observer = new MutationObserver((records) => {
      if (disposed) return;
      for (const record of records) {
        if (record.type === "characterData" && record.target.nodeType === Node.TEXT_NODE) {
          processText(record.target as Text);
        }
        for (const added of Array.from(record.addedNodes)) scan(added);
        if (record.type === "attributes" && record.target instanceof Element) {
          processElement(record.target);
        }
      }
    });

    if (document.body) {
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [...TRANSLATABLE_ATTRIBUTES],
      });
    }

    return () => {
      disposed = true;
      observer.disconnect();
      scanRef.current = () => undefined;
    };
  }, []);

  return null;
}
