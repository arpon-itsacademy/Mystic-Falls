<?php

namespace App\Support;

use DOMDocument;
use DOMElement;

final class HtmlSanitizer
{
    private const ALLOWED_TAGS = [
        'p', 'br', 'strong', 'b', 'em', 'i', 'u',
        'h2', 'h3', 'h4', 'ul', 'ol', 'li',
        'blockquote', 'a', 'span',
    ];

    public static function sanitize(?string $html): string
    {
        $html = trim((string) $html);
        if ($html === '') {
            return '';
        }

        // Convert plain text paragraphs cleanly if no HTML tags are present.
        if (! str_contains($html, '<')) {
            $lines = preg_split('/\R{2,}/', $html) ?: [$html];

            return implode("\n", array_map(
                fn ($p) => '<p>' . nl2br(e(trim($p))) . '</p>',
                array_filter($lines, fn ($p) => trim($p) !== '')
            ));
        }

        $dom = new DOMDocument('1.0', 'UTF-8');
        libxml_use_internal_errors(true);
        $dom->loadHTML(
            '<?xml encoding="utf-8" ?><div>' . $html . '</div>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD
        );
        libxml_clear_errors();

        $root = $dom->getElementsByTagName('div')->item(0);
        if (! $root) {
            return e(strip_tags($html));
        }

        self::cleanNode($root);

        $output = '';
        foreach ($root->childNodes as $child) {
            $output .= $dom->saveHTML($child);
        }

        return trim($output);
    }

    private static function cleanNode(\DOMNode $node): void
    {
        $toRemove = [];

        foreach ($node->childNodes as $child) {
            if ($child instanceof DOMElement) {
                $tag = strtolower($child->tagName);

                if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'svg'], true)) {
                    $toRemove[] = $child;
                    continue;
                }

                if (! in_array($tag, self::ALLOWED_TAGS, true)) {
                    // Strip disallowed tag while keeping safe text children? Clean children first, then unwrap.
                    self::cleanNode($child);
                    continue;
                }

                // Strip all attributes except safe href/target/rel on <a>
                $attrsToRemove = [];
                foreach ($child->attributes as $attr) {
                    $name = strtolower($attr->name);
                    if ($tag === 'a' && $name === 'href') {
                        $val = trim($attr->value);
                        if (! preg_match('/^(https?:\/\/|\/|mailto:|tel:)/i', $val)) {
                            $attrsToRemove[] = $attr->name;
                        }
                    } elseif ($tag === 'a' && in_array($name, ['target', 'rel'], true)) {
                        continue;
                    } else {
                        $attrsToRemove[] = $attr->name;
                    }
                }
                foreach ($attrsToRemove as $attrName) {
                    $child->removeAttribute($attrName);
                }
            }

            if ($child->hasChildNodes()) {
                self::cleanNode($child);
            }
        }

        foreach ($toRemove as $rm) {
            $node->removeChild($rm);
        }
    }
}
