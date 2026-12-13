import React, { useState } from 'react';
import {
  Building,
  Building2,
  Loader2,
  Mail,
  Pen,
  Phone,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Employee } from '../types';
import { SearchInput } from './ui/SearchInput';

interface EmployeesViewProps {
  employees: Employee[];
  isBitrixConnected: boolean;
  isBitrixSyncing?: boolean;
  onSyncBitrixEmployees: () => void;
  onOpenBitrixModal: () => void;
  onOpenAddEmployee: () => void;
  onEditEmployee: (emp: Employee) => void;
  onDeleteEmployee: (id: number) => void;
}

export function EmployeesView({
  employees,
  isBitrixConnected,
  isBitrixSyncing = false,
  onSyncBitrixEmployees,
  onOpenBitrixModal,
  onOpenAddEmployee,
  onEditEmployee,
  onDeleteEmployee,
}: EmployeesViewProps) {
  const [search, setSearch] = useState('');

  const q = search.toLowerCase();
  const filtered = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(q) ||
      emp.position.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.phone.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Сотрудники предприятия
          </h2>
          <p className="text-xs text-slate-500">
            Список сотрудников, должности, отделы и контактные данные
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-56">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Поиск по ФИО, отделу..."
              icon={Search}
            />
          </div>
          <button
            type="button"
            onClick={isBitrixConnected ? onSyncBitrixEmployees : onOpenBitrixModal}
            disabled={isBitrixSyncing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-xs sm:text-sm font-semibold rounded-xl transition-colors shrink-0 cursor-pointer whitespace-nowrap"
          >
            {isBitrixSyncing ? (
              <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
            ) : (
              <Building2 className="w-4 h-4 text-blue-700" />
            )}
            Из Битрикс24
          </button>
          <button
            type="button"
            onClick={onOpenAddEmployee}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer whitespace-nowrap"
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
          {filtered.map((emp) => (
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
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}