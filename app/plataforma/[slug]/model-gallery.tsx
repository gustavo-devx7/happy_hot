"use client";

import MediaGallery, { type GalleryMedia } from "../media-gallery";

export type ModelMedia = GalleryMedia;

export default function ModelGallery({ name, media }: { name: string; media: ModelMedia[] }) {
  return <MediaGallery name={name} media={media} />;
}
