// Uploaded files are served by src/app/media/[...path]/route.ts.
export function photoUrl(path: string) {
  return `/media/photos/${path}`;
}

export function selfieUrl(path: string) {
  return `/media/selfies/${path}`;
}
