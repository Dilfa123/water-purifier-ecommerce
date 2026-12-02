import type { ImageSourcePropType } from 'react-native';
import { ProductImageKey } from '../types';

export const PRODUCT_IMAGE_ASSETS: Record<ProductImageKey, ImageSourcePropType> = {
  'ro-wall-white': require('../../assets/products/ro-wall-white.png'),
  'ro-alkaline': require('../../assets/products/ro-alkaline.png'),
  'ro-undersink': require('../../assets/products/ro-undersink.png'),
  'ro-commercial': require('../../assets/products/ro-commercial.png'),
  'dispenser-floor': require('../../assets/products/dispenser-floor.png'),
  'dispenser-tabletop': require('../../assets/products/dispenser-tabletop.png'),
  'dispenser-cooler': require('../../assets/products/dispenser-cooler.png'),
  'pump-booster-75': require('../../assets/products/pump-booster-75.png'),
  'pump-booster-300': require('../../assets/products/pump-booster-300.png'),
  'filter-sediment': require('../../assets/products/filter-sediment.png'),
  'filter-carbon': require('../../assets/products/filter-carbon.png'),
  'filter-membrane': require('../../assets/products/filter-membrane.png'),
  'filter-alkaline': require('../../assets/products/filter-alkaline.png'),
  'filter-uv': require('../../assets/products/filter-uv.png'),
  'spare-smps': require('../../assets/products/spare-smps.png'),
  'spare-valve': require('../../assets/products/spare-valve.png'),
  'spare-tubing': require('../../assets/products/spare-tubing.png'),
};

export function resolveProductImageSource(
  imageKey: ProductImageKey,
  imageUrl?: string
): ImageSourcePropType {
  if (imageUrl && imageUrl.startsWith('https://res.cloudinary.com/')) {
    return { uri: imageUrl };
  }
  return PRODUCT_IMAGE_ASSETS[imageKey] ?? PRODUCT_IMAGE_ASSETS['ro-wall-white'];
}
