"use client";

import Link from "next/link";
import { ItemActionsMenu } from "@/components/app/ItemActionsMenu";
import { Topic, getYouTubeThumbnail, getSourceIcon } from "@/lib/types";
import { Icon } from "@/components/app/Icon";

interface TopicCardProps {
  topic: Topic;
  onDelete: (topicId: string) => void;
  onRename: (topic: Topic) => void;
  onMove: (topic: Topic) => void;
}

function formatDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function TopicCard({ topic, onDelete, onRename, onMove }: TopicCardProps) {
  const thumbnail = topic.sourceType === "youtube" && topic.sourceUrl
    ? getYouTubeThumbnail(topic.sourceUrl)
    : null;

  return (
    <div className="ds-card ds-card-link group relative">
      {/* Actions: revealed on hover, keyboard focus, and always on touch-sized screens */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(topic.id);
          }}
          className="inline-flex size-9 items-center justify-center rounded-full bg-danger text-white shadow-card transition-opacity hover:opacity-90"
          title="Delete topic"
        >
          <Icon name="delete" className="text-sm" />
        </button>
        <ItemActionsMenu
          onRename={() => onRename(topic)}
          onMove={() => onMove(topic)}
          buttonClassName="bg-card shadow-card"
        />
      </div>

      <Link href={`/note/topic/${topic.id}`} className="block">
        {thumbnail && (
          <div className="relative h-40 overflow-hidden rounded-t-2xl bg-control">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbnail} alt="Thumbnail" className="size-full object-cover" />
            <div className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/10" />
          </div>
        )}

        <div className="p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="rounded-lg bg-rust-wash p-1.5 text-rust">
              <Icon name={getSourceIcon(topic.sourceType)} />
            </div>
            <span className="text-footnote font-semibold uppercase text-supporting">
              {topic.sourceType}
            </span>
          </div>

          <h3 className="mb-3 line-clamp-2 text-headline text-label transition-colors group-hover:text-rust">
            {topic.title}
          </h3>

          {/* Material Indicators */}
          <div className="flex flex-wrap gap-2">
            {topic.note && (
              <span className="inline-flex items-center gap-1 rounded-full bg-control px-2.5 py-0.5 text-footnote font-medium text-label">
                <Icon name="description" className="text-footnote text-supporting" />
                Notes
              </span>
            )}
            {topic.flashcards && (
              <span className="tabular inline-flex items-center gap-1 rounded-full bg-control px-2.5 py-0.5 text-footnote font-medium text-label">
                <Icon name="style" className="text-footnote text-rust" />
                {topic.flashcards.length}
              </span>
            )}
            {topic.quiz && (
              <span className="tabular inline-flex items-center gap-1 rounded-full bg-control px-2.5 py-0.5 text-footnote font-medium text-label">
                <Icon name="quiz" className="text-footnote text-rust" />
                {topic.quiz.length}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-divider px-5 py-3">
          <span className="text-footnote text-supporting">{formatDate(topic.createdAt)}</span>
          <span className="flex items-center gap-1 text-subheadline font-semibold text-rust">
            View <Icon name="arrow_forward" className="text-sm" />
          </span>
        </div>
      </Link>
    </div>
  );
}
