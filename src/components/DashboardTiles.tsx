import React from 'react';
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  CircleCheck,
  ListChecks,
} from 'lucide-react';
import {
  ActiveTab,
  Employee,
  Equipment,
  HistoryRecord,
  IssuedItemTracking,
} from '../types';

interface DashboardTilesProps {
  equipment?: Equipment[];
  employees?: Employee[];
  history?: HistoryRecord[];
  issuedItems: IssuedItemTracking[];
  onOpenIssueModal: () => void;
  onOpenReturnModal: (preselected?: IssuedItemTracking) => void;
  onOpenImportModal?: () => void;
  onOpenAddEquipment?: () => void;
  onOpenAddEmployee?: () => void;
  onNavigateToTab: (tab: ActiveTab) => void;
  onEditEquipment?: (item: Equipment) => void;
}

export function DashboardTiles({
  issuedItems,
  onOpenIssueModal,
  onOpenReturnModal,
  onNavigateToTab,
}: DashboardTilesProps) {
  const totalIssuedUnits = issuedItems.reduce(
    (sum, item) => sum + item.issuedQuantity,
    0
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4">
        <button
          id="tile-issue"
          type="button"
          onClick={onOpenIssueModal}
          className="group p-6 bg-gradient-to-br from-blue-700 to-blue-800 text-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer border border-blue-600"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <ArrowRightLeft className="w-6 h-6 text-white" />
            </div>
            <ArrowUpRight className="w-5 h-5 text-blue-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
          <div className="mt-5">
            <h3 className="font-bold text-lg">Выдать оборудование</h3>
            <p className="text-xs text-blue-100/80 mt-1">
              Оформить выдачу сотруднику под роспись
            </p>
          </div>
        </button>

        <button
          id="tile-return"
          type="button"
          onClick={() => onOpenReturnModal()}
          className="group p-6 bg-gradient-to-br from-emerald-600 to-emerald-700 text-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer border border-emerald-500"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <CircleCheck className="w-6 h-6 text-white" />
            </div>
            <ArrowDownLeft className="w-5 h-5 text-emerald-200 group-hover:-translate-x-0.5 group-hover:translate-y-0.5 transition-transform" />
          </div>
          <div className="mt-5">
            <h3 className="font-bold text-lg">Принять оборудование</h3>
            <p className="text-xs text-emerald-100/80 mt-1">
              Возврат инструмента от сотрудника на склад
            </p>
          </div>
        </button>

        <button
          id="tile-issued"
          type="button"
          onClick={() => onNavigateToTab('issued')}
          className="group p-6 bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex flex-col justify-between cursor-pointer border border-indigo-500"
        >
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <ListChecks className="w-6 h-6 text-white" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/20 text-white">
                {issuedItems.length} поз.
              </span>
              <ArrowUpRight className="w-5 h-5 text-indigo-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
          </div>
          <div className="mt-5">
            <h3 className="font-bold text-lg">Выданное оборудование</h3>
            <p className="text-xs text-indigo-100/80 mt-1">
              {totalIssuedUnits} шт. на руках у сотрудников • поиск и просмотр
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
