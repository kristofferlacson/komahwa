import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { errorMessage } from './api.ts';
import { useAccount } from './auth.ts';
import { useSample, useTitles } from './queries.ts';

/**
 * The generated demo titles: whether the reader has them, and the two things that can be done
 * about it. The account menu and Home both offer them, so the wording lives here once.
 */
export function useSampleTitles() {
  const { signedIn } = useAccount();
  const navigate = useNavigate();
  const sample = useSample();
  const all = useTitles({}, signedIn);
  const hasSample = all.data?.titles.some((title) => title.isSample) ?? false;

  const load = () => {
    toast.promise(sample.load.mutateAsync(), {
      loading: 'Creating sample titles. This takes a few seconds.',
      success: () => ({
        message: 'Sample titles are in your library.',
        action: { label: 'Open library', onClick: () => void navigate('/library') },
      }),
      error: (error) => errorMessage(error),
    });
  };
  const remove = () => {
    toast.promise(sample.remove.mutateAsync(), {
      loading: 'Removing sample titles.',
      success: 'Sample titles removed.',
      error: (error) => errorMessage(error),
    });
  };

  return { hasSample, load, remove, loading: sample.load.isPending, removing: sample.remove.isPending };
}
