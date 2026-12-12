import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Building,
  CircleAlert,
  FileDown,
  Mail,
  Package,
  Pen,
  Phone,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Employee, Equipment, IssuedItemTracking } from '../types';
import { exportEmployeeEquipmentPdf } from '../utils/pdfExport';
import { SearchInput } from './ui/SearchInput';

interface EmployeesViewProps {
  employees: Employee[];
  issuedItems: IssuedItemTracking[];
  equipment: Equipment[];
  onOpenAddEmployee: () => void;
  onEditEmployee: (emp: Employee) => void;
  onDeleteEmployee: (id: number) => void;
  onIssueToEmployee: (emp: Employee) => void;
  onReturnFromEmployee: (emp: Employee) => void;
}

export function EmployeesView({
  employees,
  issuedItems,
  equipment,
  onOpenAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onIssueToEmployee,
  onReturnFromEmployee,
}: EmployeesViewProps) {
  const [search, setSearch] = useState('');
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const q = search.toLowerCase();
  const filtered = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(q) ||
      emp.position.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.phone.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q)
  );

  const handleDownloadPdf = async (emp: Employee) => {
    const empItems = issuedItems.filter((it) => it.employeeName === emp.name);
    setGeneratingId(emp.id);
    setErrorMsg(null);
    try {
      await exportEmployeeEquipmentPdf(emp, empItems, equipment);
    } catch (err: unknown) {
      console.error(err);
      const message =
        err instanceof Error ? err.message : 'Не удалось создать PDF';
      setErrorMsg(message);
    } finally {
      setGeneratingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {errorMsg && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs sm:text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CircleAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Скрыть
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Сотрудники предприятия
          </h2>
          <p className="text-xs text-slate-500">
            Ответственные лица, инженеры, техники и учёт числящегося за ними
            оборудования
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-full sm:w-64">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Поиск по ФИО, отделу..."
              icon={Search}
            />
          </div>
          <button
            type="button"
            onClick={onOpenAddEmployee}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Добавить
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
          <p className="text-sm font-semibold text-slate-800">
            Сотрудники не найдены
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Добавьте нового сотрудника или измените поисковый фильтр
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((emp) => {
            const empItems = issuedItems.filter(
              (it) => it.employeeName === emp.name
            );
            const totalQty = empItems.reduce(
              (sum, it) => sum + it.issuedQuantity,
              0
            );
            const isGenerating = generatingId === emp.id;

            return (
              <div
                key={emp.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-slate-900">
                        {emp.name}
                      </h3>
                      <div className="text-xs font-medium text-blue-700 mt-0.5">
                        {emp.position || 'Должность не указана'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditEmployee(emp)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="Редактировать"
                      >
                        <Pen className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEmployee(emp.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Удалить"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
                    {emp.department && (
                      <div className="flex items-center gap-2">
                        <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{emp.department}</span>
                      </div>
                    )}
                    {emp.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a
                          href={`tel:${emp.phone}`}
                          className="hover:text-blue-700"
                        >
                          {emp.phone}
                        </a>
                      </div>
                    )}
                    {emp.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <a
                          href={`mailto:${emp.email}`}
                          className="hover:text-blue-700 truncate"
                        >
                          {emp.email}
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-blue-700" />
                        На руках у сотрудника:
                      </span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                          totalQty > 0
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {totalQty} шт.
                      </span>
                    </div>

                    {empItems.length === 0 ? (
                      <div className="text-[11px] text-slate-400 italic">
                        Оборудование не выдавалось
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {empItems.map((it, idx) => (
                          <div
                            key={idx}
                            className="text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-bold text-blue-900 mr-1.5">
                                {it.inventoryNumber}
                              </span>
                              <span className="text-slate-700 truncate">
                                {it.equipmentName}
                              </span>
                            </div>
                            <span className="shrink-0 font-semibold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                              {it.issuedQuantity} шт.
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onIssueToEmployee(emp)}
                    className="w-full flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold rounded-xl border border-blue-200 transition-colors cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-blue-700" />
                    Выдать
                  </button>
                  {totalQty > 0 && (
                    <button
                      type="button"
                      onClick={() => onReturnFromEmployee(emp)}
                      className="w-full flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-xl border border-emerald-200 transition-colors cursor-pointer"
                      title="Принять возврат числящегося оборудования"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-700" />
                      Принять возврат ({totalQty})
                    </button>
                  )}
                  {totalQty > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(emp)}
                      disabled={isGenerating}
                      className="w-full flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                      title="Скачать PDF со списком оборудования"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      {isGenerating ? 'Готовим PDF...' : 'Список PDF'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
