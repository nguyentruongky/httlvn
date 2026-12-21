import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Church, Loader2, Search, UserRound } from 'lucide-react';
import { api } from '@/lib/api';
import { useDetailPopups } from '@/components/details/detail-popup-context';

type HomeSearchProps = { onSearchModeChange: (searching: boolean) => void };

export function HomeSearch({ onSearchModeChange }: HomeSearchProps) {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const { openChurch, openPastor } = useDetailPopups();

  const clearSearch = () => {
    setInput('');
    setQuery('');
    onSearchModeChange(false);
  };

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = input.trim();
    if (!nextQuery) {
      clearSearch();
      return;
    }
    setQuery(nextQuery);
    onSearchModeChange(true);
  };

  const { data, isFetching, isError } = useQuery({
    queryKey: ['home-search', query],
    queryFn: async () => {
      const response = await api.api.search.$get({ query: { q: query } });
      if (!response.ok) throw new Error('Search failed');
      const body = await response.json();
      if (!('results' in body)) throw new Error('Search failed');
      return body;
    },
    enabled: query.length > 0,
    staleTime: 60_000,
  });

  return (
    <section aria-label="Tìm kiếm Hội Thánh và giáo phẩm" className="w-full">
      <form onSubmit={submitSearch} role="search" className="relative">
        <label htmlFor="home-search" className="sr-only">Tìm Hội Thánh hoặc giáo phẩm</label>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input id="home-search" type="search" value={input}
          onChange={(event) => {
            setInput(event.target.value);
            if (!event.target.value) clearSearch();
          }}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter' && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
          }}
          placeholder="Tìm Hội Thánh hoặc giáo phẩm"
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
      </form>
      {query && (
        <div className="mt-5 space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Kết quả tìm kiếm</h2>
          {isError ? <p className="rounded-xl border border-red-100 bg-white px-4 py-4 text-sm text-red-600">Không thể tìm kiếm. Vui lòng thử lại.</p>
            : !data && isFetching ? <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tìm...</p>
            : data?.results.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-500">Không tìm thấy kết quả.</p>
            : <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {data?.results.map((result) => (
                  <button key={`${result.type}-${result.id}`} type="button"
                    onClick={() => {
                      if (result.type === 'church') openChurch(result.id);
                      else openPastor({ id: result.id, name: result.name, title: result.detail });
                    }}
                    className="flex w-full items-center gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-b-0 hover:bg-emerald-50 focus:bg-emerald-50 focus:outline-none">
                    {result.type === 'church' ? <Church className="h-5 w-5 shrink-0 text-emerald-600" /> : <UserRound className="h-5 w-5 shrink-0 text-amber-600" />}
                    <span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-900">{result.name}</span><span className="block text-xs text-slate-500">{result.type === 'church' ? 'Hội Thánh' : 'Giáo phẩm'} · {result.detail}</span></span>
                  </button>
                ))}
              </div>}
        </div>
      )}
    </section>
  );
}
