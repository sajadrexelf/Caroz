import { useRouter } from '../lib/router.tsx';
import { Showroom3D } from '../components/Showroom3D.tsx';
import type { ShowroomBodyType } from '../three/vehicleModels.ts';

export function ShowroomPage() {
  const { search } = useRouter();
  const params = new URLSearchParams(search);
  const rawBody = params.get('body');
  const initialBody: ShowroomBodyType =
    rawBody === 'SUV' || rawBody === 'SPORTS' || rawBody === 'SEDAN'
      ? rawBody
      : 'SEDAN';

  return (
    <div className="relative w-full overflow-hidden">
      <Showroom3D initialBodyType={initialBody} heightClass="h-[calc(100vh-64px)] w-full" />
    </div>
  );
}
