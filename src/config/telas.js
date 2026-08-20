import {
  CalendarDays,
  ClipboardList,
  Clock3,
  CloudCog,
  Factory,
  Gauge,
  Package,
  Route,
  Settings2,
  ShoppingCart,
  Users,
  Warehouse,
} from "lucide-react";


export const TELAS_NAVEGACAO = [
  {
    id: "injetoras",
    nome: "Injetoras",
    icone: Factory,
  },

  {
    id: "produtos",
    nome: "Produtos",
    icone: Package,
  },

  {
    id: "produto-injetora",
    nome: "Produto × Injetora",
    icone: Settings2,
  },

  {
    id: "processo",
    nome: "Processo",
    icone: Gauge,
  },

  {
    id: "turnos",
    nome: "Turnos",
    icone: Clock3,
  },

  {
    id: "calendario",
    nome: "Calendário",
    icone: CalendarDays,
  },

  {
    id: "estoque",
    nome: "Estoque",
    icone: Warehouse,
  },

  {
    id: "pedidos",
    nome: "Pedidos",
    icone: ShoppingCart,
  },

  {
    id: "necessidades",
    nome: "Necessidades",
    icone: ClipboardList,
  },

  {
    id: "programacao",
    nome: "Programação",
    icone: Route,
  },

  {
    id: "integracao-omie",
    nome: "Integração Omie",
    icone: CloudCog,
  },

  {
    id: "usuarios",
    nome: "Usuários",
    icone: Users,
  },
];