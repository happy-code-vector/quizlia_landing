import Image from "next/image"
import Link from "next/link"
import { Play } from "lucide-react"
import type { StudyPage } from "@/content/study/pages"

// Un-boxed video guide tile: 16:9 thumbnail stays crisp with shadow-card; metadata sits on the open canvas.
export function VideoCard({ page, eager = false }: { page: StudyPage; eager?: boolean }) {
  if (!page.video) return null
  return (
    <Link
      href={`/study/${page.slug}`}
      prefetch={false}
      className="group flex h-full items-start gap-3.5 sm:flex-col sm:gap-0"
    >
      <span className="relative block aspect-video w-36 shrink-0 overflow-hidden rounded-xl border border-divider bg-label shadow-card sm:w-full">
        <Image
          src={`https://i.ytimg.com/vi/${page.video.id}/mqdefault.jpg`}
          alt=""
          width={320}
          height={180}
          unoptimized
          priority={eager}
          className="size-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-card transition-transform duration-150 group-hover:scale-105 sm:size-12">
            <Play aria-hidden="true" strokeWidth={1.75} className="ml-0.5 size-5 fill-current" />
          </span>
          <span className="sr-only">Video</span>
        </span>
      </span>
      <span className="min-w-0 sm:pt-3">
        <span className="block text-footnote font-semibold uppercase tracking-wide text-rust-on-tint">{page.video.channel}</span>
        <span className="mt-0.5 block text-headline text-label transition-colors duration-150 group-hover:text-rust-on-tint">{page.title}</span>
        <span className="mt-0.5 block text-footnote text-supporting">Notes · 3 flashcards · Quiz</span>
      </span>
    </Link>
  )
}
