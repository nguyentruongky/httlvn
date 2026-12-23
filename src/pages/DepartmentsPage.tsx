import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Users, Building, UserCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea, Label } from '@/components/ui/form';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Card } from '@/components/ui/card';
import { useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate, useRouterState } from '@tanstack/react-router';

export function DepartmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: state => state.location.pathname });
  const mobileCreateRoute = pathname === '/departments/new';
  const [sheetOpen, setSheetOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const update = () => setIsDesktop(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [levelScope, setLevelScope] = useState('Toàn Khu vực & Chi hội');
  const [headName, setHeadName] = useState('');
  const [headTitle, setHeadTitle] = useState('Trưởng Ban Chuyên Trách');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const res = await api.api.departments.$get();
      if (!res.ok) throw new Error('Failed to load departments');
      return res.json();
    },
  });

  const createDeptMutation = useMutation({
    mutationFn: async () => {
      const res = await api.api.departments.$post({
        json: {
          code: code.trim().toUpperCase(),
          name: name.trim(),
          levelScope,
          headName: headName.trim(),
          headTitle: headTitle.trim(),
          activeUnitsCount: 30,
          totalMembersCount: 650,
          description: description.trim(),
        },
      });
      if (!res.ok) throw new Error('Failed to create department');
      return res.json();
    },
    onSuccess: () => {
      setSheetOpen(false);
      if (mobileCreateRoute) void navigate({ to: '/departments' });
      setCode('');
      setName('');
      setHeadName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const depts = data?.departments ?? [];

  return (
    <div className="space-y-6">
      {(!sheetOpen || isDesktop) && !mobileCreateRoute && <><div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
            Ban Ngành & Mục Vụ
          </h1>
          <p className="text-sm text-slate-500 mt-1 leading-snug">
            Hệ thống ban chuyên môn từ cấp Ban Đại Diện Khu vực đến từng Chi hội cơ sở
          </p>
        </div>

        <Button variant="primary" onClick={() => { if (window.matchMedia('(max-width: 767px)').matches) void navigate({ to: '/departments/new' }); else setSheetOpen(true); }}>
          <Plus className="h-4 w-4" />
          <span>Thêm Ban Ngành</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-48 rounded-xl bg-white border border-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {depts.map((dept) => (
            <Card
              key={dept.id}
              className="p-4 space-y-3 hover:border-indigo-300/60 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md leading-none">
                      {dept.code}
                    </span>
                    <span className="text-base font-medium text-slate-500 leading-tight">
                      {dept.levelScope}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-sm font-bold text-slate-900 leading-tight">{dept.name}</h2>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{dept.description}</p>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm">
                <div className="flex items-center gap-2">
                  <Building className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900 leading-tight">{dept.activeUnitsCount} Chi hội</p>
                    <p className="text-sm text-slate-500 leading-tight">Đang sinh hoạt</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-500 shrink-0" />
                  <div>
                    <p className="font-bold text-slate-900 leading-tight">
                      {dept.totalMembersCount.toLocaleString('vi-VN')}
                    </p>
                    <p className="text-sm text-slate-500 leading-tight">Ban viên tham gia</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-2 text-sm text-slate-600 leading-tight">
                <UserCircle2 className="h-4 w-4 text-slate-400 shrink-0" />
                <span>
                  <strong className="text-slate-900">{dept.headName}</strong> · {dept.headTitle}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}</>}

      {isDesktop && <ResponsiveSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Thành Lập Ban Ngành Chuyên Môn"
        description="Bổ sung ban ngành mới vào cơ cấu tổ chức Hội Thánh."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim() || !name.trim() || !headName.trim() || !description.trim()) return;
            createDeptMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="dept-code">Mã Ban</Label>
              <Input
                id="dept-code"
                type="text"
                required
                placeholder="BAN-XH"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full uppercase"
              />
            </div>

            <div>
              <Label htmlFor="dept-level-scope">Phạm vi cấp</Label>
              <Select
                id="dept-level-scope"
                value={levelScope}
                onChange={(e) => setLevelScope(e.target.value)}
                className="w-full"
              >
                <option value="Toàn Khu vực & Chi hội">Toàn Khu vực & Chi hội</option>
                <option value="Ban Đại Diện TP.HCM">Ban Đại Diện TP.HCM</option>
                <option value="Cấp Chi hội">Cấp Chi hội</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="dept-name">Tên Ban Ngành</Label>
            <Input
              id="dept-name"
              type="text"
              required
              placeholder="VD: Ban Y Tế & Từ Thiện Xã Hội"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="dept-head-name">Trưởng Ban</Label>
              <Input
                id="dept-head-name"
                type="text"
                required
                placeholder="Ms / Chấp sự..."
                value={headName}
                onChange={(e) => setHeadName(e.target.value)}
                className="w-full"
              />
            </div>

            <div>
              <Label htmlFor="dept-head-title">Chức danh</Label>
              <Input
                id="dept-head-title"
                type="text"
                value={headTitle}
                onChange={(e) => setHeadTitle(e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="dept-description">Chức năng & Nhiệm vụ</Label>
            <Textarea
              id="dept-description"
              rows={3}
              required
              placeholder="Mô tả hoạt động mục vụ của ban ngành..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full"
            />
          </div>

          <Button type="submit" variant="primary" className="w-full">
            Lưu Ban Ngành
          </Button>
        </form>
      </ResponsiveSheet>}
      {mobileCreateRoute && (
        <section className="w-full bg-white">
          <button type="button" onClick={() => { void navigate({ to: '/departments' }); }} className="flex h-12 items-center gap-1 pl-4 pt-2 text-base text-slate-700"><ChevronLeft className="h-5 w-5" />Quay lại</button>
          <h2 className="px-4 pb-1 text-xl font-bold text-slate-900">Thành Lập Ban Ngành Chuyên Môn</h2>
          <p className="px-4 pb-4 text-sm text-slate-500">Bổ sung ban ngành mới vào cơ cấu tổ chức Hội Thánh.</p>
          <form onSubmit={(e) => { e.preventDefault(); if (!code.trim() || !name.trim() || !headName.trim() || !description.trim()) return; createDeptMutation.mutate(); }} className="space-y-4 px-4 pb-0">
            <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="dept-code-mobile">Mã Ban</Label><Input id="dept-code-mobile" required placeholder="BAN-XH" value={code} onChange={(e) => setCode(e.target.value)} className="w-full uppercase" /></div><div><Label htmlFor="dept-level-mobile">Phạm vi cấp</Label><Select id="dept-level-mobile" value={levelScope} onChange={(e) => setLevelScope(e.target.value)} className="w-full"><option>Toàn Khu vực & Chi hội</option><option>Ban Đại Diện TP.HCM</option><option>Cấp Chi hội</option></Select></div></div>
            <div><Label htmlFor="dept-name-mobile">Tên Ban Ngành</Label><Input id="dept-name-mobile" required value={name} onChange={(e) => setName(e.target.value)} className="w-full" /></div>
            <div className="grid grid-cols-2 gap-3"><div><Label htmlFor="dept-head-mobile">Trưởng Ban</Label><Input id="dept-head-mobile" required value={headName} onChange={(e) => setHeadName(e.target.value)} className="w-full" /></div><div><Label htmlFor="dept-title-mobile">Chức danh</Label><Input id="dept-title-mobile" value={headTitle} onChange={(e) => setHeadTitle(e.target.value)} className="w-full" /></div></div>
            <div><Label htmlFor="dept-desc-mobile">Chức năng &amp; Nhiệm vụ</Label><Textarea id="dept-desc-mobile" rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full" /></div>
            <Button type="submit" variant="primary" className="w-full">Lưu Ban Ngành</Button>
          </form>
        </section>
      )}
    </div>
  );
}
