/**
 * Демо-режим (без MYDOC_TOKEN) и шаблоны протоколов.
 * Шаблоны — локальная часть: в API MyDoc методов протоколов нет (подтверждено
 * организатором: «для кейса достаточно реализовать представление локально»).
 */

export const clinics = [
  {
    id: 2,
    name: "МЦ доктора Аладинской",
    short_name: "MD",
    address: "г. Петропавловск, ул. Интернациональная, 90",
    phone: "+7 (7152) 500-999",
  },
  {
    id: 19,
    name: "MD-2",
    short_name: "MD-2",
    address: "г. Петропавловск, ул. Интернациональная, 90",
    phone: "+7 (7152) 500-999",
  },
];

export const services = [
  { id: 9368, branch_id: 2, cat_id: 1, name: "УЗИ органов брюшной полости", cost: 8500, duration: 1200, isonline: 1 },
  { id: 9412, branch_id: 2, cat_id: 1, name: "УЗИ органов малого таза", cost: 12500, duration: 1200, isonline: 1 },
  { id: 9369, branch_id: 2, cat_id: 1, name: "УЗИ почек", cost: 8000, duration: 1200, isonline: 1 },
  { id: 9413, branch_id: 2, cat_id: 2, name: "1 скрининг по беременности", cost: 15000, duration: 1800, isonline: 1 },
  { id: 11109, branch_id: 19, cat_id: 3, name: "УЗИ почек", cost: 10000, duration: 1200, isonline: 1 },
];

export const categories = [
  { id: 1, branch_id: 2, name: "УЗИ-диагностика" },
  { id: 2, branch_id: 2, name: "Беременность" },
  { id: 3, branch_id: 19, name: "УЗИ-диагностика" },
];

export const staff = [
  { id: 435, branch_id: 2, fullname: "Аладинский Вячеслав", position: "Врач УЗД", rating: 5, reviews_count: 18, serviceIds: [9368, 9412, 9369] },
  { id: 436, branch_id: 2, fullname: "Сулейменова Камилла", position: "Акушер-гинеколог", rating: 5, reviews_count: 24, serviceIds: [9412, 9413] },
  { id: 437, branch_id: 2, fullname: "Ахметов Иванов Дональдович", position: "Врач УЗД", rating: 4, reviews_count: 11, serviceIds: [9368, 9369] },
  { id: 438, branch_id: 2, fullname: "Матвеев Денис Константинович", position: "Педиатр", rating: 5, reviews_count: 7, serviceIds: [9368] },
  { id: 437, branch_id: 19, fullname: "Ахметов Иванов Дональдович", position: "Врач УЗД", rating: 4, reviews_count: 11, serviceIds: [11109] },
  { id: 439, branch_id: 19, fullname: "Харитонов Сергей Миронович", position: "Акушер-гинеколог", rating: 5, reviews_count: 9, serviceIds: [11109] },
];

export const templates = [
  {
    id: "tpl-uzi",
    name: "Протокол УЗИ",
    specialty: "УЗИ-диагностика",
    branch_id: 2,
    sections: [
      { key: "area", label: "Область исследования", type: "text", required: true, placeholder: "Например, органы брюшной полости" },
      { key: "indications", label: "Показания", type: "textarea", required: false },
      { key: "description", label: "Описание исследования", type: "textarea", required: true },
      { key: "conclusion", label: "Заключение", type: "textarea", required: true },
      { key: "recommendations", label: "Рекомендации", type: "textarea", required: false },
    ],
  },
  {
    id: "tpl-gyn",
    name: "Консультация акушера-гинеколога",
    specialty: "Акушерство и гинекология",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "anamnesis", label: "Анамнез", type: "textarea", required: true },
      { key: "exam", label: "Данные осмотра", type: "textarea", required: true },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
      { key: "recommendations", label: "Рекомендации", type: "textarea", required: false },
    ],
  },
  {
    id: "tpl-therapist",
    name: "Консультация терапевта",
    specialty: "Терапия",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "anamnesis", label: "Анамнез заболевания", type: "textarea", required: true },
      { key: "objective", label: "Объективный статус", type: "textarea", required: true },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
    ],
  },
  {
    id: "tpl-certificate",
    name: "Справка",
    specialty: "Справки",
    branch_id: 2,
    sections: [
      { key: "purpose", label: "Цель выдачи", type: "text", required: true },
      { key: "conclusion", label: "Заключение", type: "textarea", required: true },
      { key: "valid_until", label: "Действительна до", type: "text", required: false },
    ],
  },
  {
    id: "tpl-cardio",
    name: "Консультация кардиолога",
    specialty: "Кардиология",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "anamnesis", label: "Анамнез", type: "textarea", required: true },
      { key: "exam", label: "Объективный статус, АД, пульс", type: "textarea", required: true },
      { key: "ecg", label: "ЭКГ и обследования", type: "textarea", required: false },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
    ],
  },
  {
    id: "tpl-pediatr",
    name: "Осмотр педиатра",
    specialty: "Педиатрия",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "anamnesis", label: "Анамнез", type: "textarea", required: true },
      { key: "exam", label: "Осмотр, вес и рост", type: "textarea", required: true },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
      { key: "recommendations", label: "Рекомендации родителям", type: "textarea", required: false },
    ],
  },
  {
    id: "tpl-neuro",
    name: "Консультация невролога",
    specialty: "Неврология",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "status", label: "Неврологический статус", type: "textarea", required: true },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
    ],
  },
  {
    id: "tpl-ent",
    name: "Осмотр ЛОР",
    specialty: "Оториноларингология",
    branch_id: 2,
    sections: [
      { key: "complaints", label: "Жалобы", type: "textarea", required: true },
      { key: "exam", label: "Осмотр ЛОР-органов", type: "textarea", required: true },
      { key: "diagnosis", label: "Диагноз", type: "text", required: true },
      { key: "prescriptions", label: "Назначения", type: "textarea", required: true },
    ],
  },
];

export const bonuses = {
  2: {
    balance: 1250,
    history: [
      { id: 1, date: "2026-11-27", title: "Начисление за визит", amount: 550 },
      { id: 2, date: "2026-12-01", title: "Бонус за отзыв", amount: 700 },
    ],
    expires_at: "2027-06-01",
  },
  19: {
    balance: 400,
    history: [{ id: 3, date: "2026-12-02", title: "Приветственный бонус", amount: 400 }],
    expires_at: "2027-03-01",
  },
};

export { today, addDays } from "./dates.mjs";
