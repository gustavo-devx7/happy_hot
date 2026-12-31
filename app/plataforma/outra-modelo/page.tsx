import MediaGallery, { type GalleryMedia } from "../media-gallery";

const media: GalleryMedia[] = [
  "a1", "b2", "c3", "d4", "e5", "f6", "g7", "h8", "i9",
].map((seed) => ({
  type: "foto",
  src: `https://picsum.photos/seed/${seed}/800/1000`,
}));

export default function OutraModeloPage() {
  return <MediaGallery name="Outra modelo" media={media} />;
}
