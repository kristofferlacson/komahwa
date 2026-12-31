/** File extensions of the page images an import accepts, lower-case with the dot. */
export const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'] as const;

export const isImageExtension = (extension: string) => (IMAGE_EXTENSIONS as readonly string[]).includes(extension.toLowerCase());
