import type { Route } from './+types/api.cloudinary-signature';
import { generateCloudinarySignature } from '~/server/cloudinary.server';

export async function POST({ request }: Route.ActionArgs) {
  try {
    const signature = await generateCloudinarySignature();
    return Response.json(signature);
  } catch (error) {
    return Response.json(
      { error: 'Failed to generate signature' },
      { status: 500 }
    );
  }
}
