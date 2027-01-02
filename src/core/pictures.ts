import { DEFAULT_PICTURE, PICTURE_NAMES, type PictureName } from './names';

/**
 * Reads the chosen picture from an untrusted value: a name that is not one of the pictures gives the default one.
 */
export function repairPicture(value: unknown): PictureName {
  return PICTURE_NAMES.find((name) => name === value) ?? DEFAULT_PICTURE;
}
