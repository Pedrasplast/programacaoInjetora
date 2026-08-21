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
  BarChart3,
} from "lucide-react";


export const GRUPOS_NAVEGACAO = [
  {
    id: "cadastros",
    nome: "Cadastros",
  },

  {
    id: "producao",
    nome: "Produção",
  },

  {
    id: "sistema",
    nome: "Sistema",
  },
];


export const TELAS_NAVEGACAO = [
  {
    id: "injetoras",
    nome: "Injetoras",
    rota: "/injetoras",
    icone: Factory,
    grupo: "cadastros",
  },

  {
    id: "produtos",
    nome: "Produtos",
    rota: "/produtos",
    icone: Package,
    grupo: "cadastros",
  },

  {
    id: "produto-injetora",
    nome: "Produto × Injetora",
    rota: "/produto-injetora",
    icone: Settings2,
    grupo: "cadastros",
  },

  {
    id: "processo",
    nome: "Ciclos",
    rota: "/processo",
    icone: Gauge,
    grupo: "cadastros",
  },

  {
    id: "turnos",
    nome: "Turnos",
    rota: "/turnos",
    icone: Clock3,
    grupo: "cadastros",
  },

  {
    id: "calendario",
    nome: "Calendário",
    rota: "/calendario",
    icone: CalendarDays,
    grupo: "cadastros",
  },

  {
    id: "estoque",
    nome: "Estoque",
    rota: "/estoque",
    icone: Warehouse,
    grupo: "cadastros",
  },

  {
    id: "pedidos",
    nome: "Pedidos",
    rota: "/pedidos",
    icone: ShoppingCart,
    grupo: "producao",
  },

  {
    id: "necessidades",
    nome: "Necessidades",
    rota: "/necessidades",
    icone: ClipboardList,
    grupo: "producao",
  },

  {
    id: "programacao",
    nome: "Programação",
    rota: "/programacao",
    icone: Route,
    grupo: "producao",
  },

  {
    id: "decisao-producao",
    nome: "Decisão de Produção",
    rota: "/decisao-producao",
    icone: BarChart3,
    grupo: "producao",
  },

  {
    id: "integracao-omie",
    nome: "Integração Omie",
    rota: "/integracao-omie",
    icone: CloudCog,
    grupo: "sistema",
  },

  {
    id: "usuarios",
    nome: "Usuários",
    rota: "/usuarios",
    icone: Users,
    grupo: "sistema",
  },
];


export function obterRotaTela(
  telaId,
) {
  return (
    TELAS_NAVEGACAO.find(
      (
        tela,
      ) =>
        tela.id ===
        telaId,
    )?.rota ||
    "/injetoras"
  );
}
