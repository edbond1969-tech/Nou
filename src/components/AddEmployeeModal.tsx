import React, { useEffect, useState } from 'react';
import { Check, Pen, UserPlus } from 'lucide-react';
import { Employee } from '../types';
import { Modal } from './ui/Modal';
import { ControlledInput } from './ui/ControlledInput';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employee: Omit<Employee, 'id'>, editId?: number) => void;
  editingEmployee: Employee | null;
}

export function AddEmployeeModal({
  isOpen,
  onClose,
  onSave,
  editingEmployee,
}: AddEmployeeModalProps) {
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (editingEmployee) {
      setName(editingEmployee.name);
      setPosition(editingEmployee.position || '');
      setDepartment(editingEmployee.department || '');
      setPhone(editingEmployee.phone || '');
      setEmail(editingEmployee.email || '');
    } else {
      setName('');
      setPosition('');
      setDepartment('');
      setPhone('');
      setEmail('');
    }
  }, [editingEmployee, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        position: position.trim(),
        department: department.trim(),
        phone: phone.trim(),
        email: email.trim(),
      },
      editingEmployee ? editingEmployee.id : undefined
    );
    onClose();
  };

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
      >
        Отмена
      </button>
      <button
        id="btn-save-employee"
        type="submit"
        form="employee-form"
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
      >
        <Check className="w-4 h-4" />
        {editingEmployee ? 'Сохранить изменения' : 'Добавить сотрудника'}
      </button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editingEmployee ? 'Редактировать сотрудника' : 'Добавить сотрудника'
      }
      subtitle="Введите личные и контактные данные сотрудника"
      icon={
        editingEmployee ? (
          <Pen className="w-5 h-5" />
        ) : (
          <UserPlus className="w-5 h-5" />
        )
      }
      size="sm"
      footer={footer}
    >
      <form id="employee-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            ФИО Сотрудника <span className="text-red-500">*</span>
          </label>
          <ControlledInput
            value={name}
            onChange={setName}
            placeholder="Иванов Иван Иванович"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Должность
          </label>
          <ControlledInput
            value={position}
            onChange={setPosition}
            placeholder="Инженер-геодезист, Менеджер..."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Отдел / Подразделение
          </label>
          <ControlledInput
            value={department}
            onChange={setDepartment}
            placeholder="Отдел изысканий, IT-отдел..."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Телефон
          </label>
          <ControlledInput
            value={phone}
            onChange={setPhone}
            placeholder="+7-999-123-45-67"
            type="tel"
            autoCapitalize="none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Электронная почта (Email)
          </label>
          <ControlledInput
            value={email}
            onChange={setEmail}
            placeholder="ivanov@company.ru"
            type="email"
            autoCapitalize="none"
          />
        </div>
      </form>
    </Modal>
  );
}
