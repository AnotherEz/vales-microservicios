-- Respaldo original del grupo (backup_vales.dump) convertido a SQL plano con INSERT, para poder pegarlo en el editor SQL de Supabase.
-- Generado con: pg_restore a una base temporal + pg_dump --inserts --no-owner --no-privileges.
--
-- PostgreSQL database dump
--


-- Dumped from database version 18.0
-- Dumped by pg_dump version 18.0




--
-- Name: centro_costo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.centro_costo (
    cod_centro_costo character varying(15) NOT NULL,
    descripcion character varying(200) NOT NULL
);


--
-- Name: contrato_vale; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contrato_vale (
    cod_contrato character varying(10) NOT NULL,
    ruc character varying(11) NOT NULL,
    monto_total numeric(14,2),
    fecha_inicio date,
    fecha_fin date,
    observacion text,
    estado boolean DEFAULT true
);


--
-- Name: estado_vale; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.estado_vale (
    codigo integer NOT NULL,
    descripcion character varying(50)
);


--
-- Name: localidad; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.localidad (
    id_localidad character varying(2) NOT NULL,
    nom_localidad character varying(100) NOT NULL,
    id_zona character varying(2) NOT NULL
);


--
-- Name: logis_contrato_vale; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.logis_contrato_vale (
    cod_contrato character varying(10) NOT NULL,
    ruc character varying(11) NOT NULL,
    monto_total numeric(14,2),
    fecha_inicio date,
    fecha_fin date,
    observacion text,
    estado boolean DEFAULT true
);


--
-- Name: logis_vales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.logis_vales (
    codigo_vale character varying(15) NOT NULL,
    cod_zonal character varying(2) NOT NULL,
    cod_localidad character varying(2) NOT NULL,
    cod_proveedor character varying(11) NOT NULL,
    nrocontrato character varying(10),
    cod_trabajador character varying(8) NOT NULL,
    fecha_emision timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    id_suministro character varying(15),
    cantidad_emitida numeric(14,2),
    precio numeric(14,2),
    cod_centrocosto character varying(15),
    codigo_unidad integer,
    estado_vale integer DEFAULT 0,
    observacion text,
    fecha_consumo timestamp without time zone,
    cantidad_consumida numeric(14,2),
    precio_real numeric(14,2),
    importe numeric(14,2),
    ticket character varying(15),
    usuario character varying(8),
    codigo_factura integer,
    observacion_anulacion text,
    fecha_operacion_autorizacion timestamp without time zone,
    fecha_anulacion timestamp without time zone,
    estado_comprobante boolean DEFAULT false,
    estado boolean DEFAULT true
);


--
-- Name: persona; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persona (
    codigo_persona integer NOT NULL,
    nombre character varying(100) NOT NULL,
    ap_paterno character varying(100),
    ap_materno character varying(100)
);


--
-- Name: persona_codigo_persona_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.persona_codigo_persona_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: persona_codigo_persona_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.persona_codigo_persona_seq OWNED BY public.persona.codigo_persona;


--
-- Name: proveedor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.proveedor (
    cod_proveedor character varying(11) NOT NULL,
    razon_social character varying(250) NOT NULL
);


--
-- Name: trabajador; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.trabajador (
    dni character varying(8) NOT NULL,
    codigo_persona integer NOT NULL,
    cod_estado boolean DEFAULT true,
    centro_costo character varying(15),
    cod_uni_organizativa character varying(10)
);


--
-- Name: unidad_maquinaria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.unidad_maquinaria (
    codigo integer NOT NULL,
    descripcion character varying(150),
    tipo_vehiculo character varying(100),
    placa character varying(15)
);


--
-- Name: unidad_maquinaria_codigo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.unidad_maquinaria_codigo_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: unidad_maquinaria_codigo_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.unidad_maquinaria_codigo_seq OWNED BY public.unidad_maquinaria.codigo;


--
-- Name: unidad_organizativa; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.unidad_organizativa (
    cod_uni_organizativa character varying(10) NOT NULL,
    unidad_organizativa character varying(150) NOT NULL,
    estado boolean DEFAULT true
);


--
-- Name: vales; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vales (
    codigo_vale character varying(10) NOT NULL,
    cod_zonal character varying(2) NOT NULL,
    cod_localidad character varying(2) NOT NULL,
    cod_proveedor character varying(11) NOT NULL,
    nrocontrato character varying(10),
    cod_trabajador character varying(8) NOT NULL,
    fecha_emision timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    id_suministro character varying(15),
    cantidad_emitida numeric(14,2),
    precio_contrato numeric(14,2),
    cod_centrocosto character varying(15),
    codigo_unidad_movil integer,
    estado_vale integer DEFAULT 0,
    observacion text,
    fecha_consumo timestamp without time zone,
    cantidad_consumida numeric(14,2),
    precio_real numeric(14,2),
    importe numeric(14,2),
    ticket character varying(15),
    usuario character varying(8),
    codigo_factura integer,
    observacion_anulacion text,
    fecha_autorizacion timestamp without time zone,
    fecha_anulacion timestamp without time zone,
    estado_comprobante integer
);


--
-- Name: zonal; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.zonal (
    id_zona character varying(2) NOT NULL,
    nom_zona character varying(100) NOT NULL
);


--
-- Name: persona codigo_persona; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona ALTER COLUMN codigo_persona SET DEFAULT nextval('public.persona_codigo_persona_seq'::regclass);


--
-- Name: unidad_maquinaria codigo; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.unidad_maquinaria ALTER COLUMN codigo SET DEFAULT nextval('public.unidad_maquinaria_codigo_seq'::regclass);


--
-- Data for Name: centro_costo; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.centro_costo VALUES
	('90211101', 'PLANTA DE TRATAMIENTO CURUMUY UBICADO: PIURA'),
	('90211212', 'POZO PACHITEA UBICADO: Piura'),
	('90211213', 'POZO SAN PEDRO UBICADO: Piura'),
	('90211214', 'POZO LOS ALGARROBOS UBICADO: Piura'),
	('90211215', 'POZO VICUS UBICADO: Piura'),
	('90212204', 'RESERVORIO URB. LOS JAZMINES PNP UBICADO:PIURA'),
	('90212205', 'RESERVORIO A.H. SANTA ROSA UBICADO:PIURA'),
	('90212211', 'RESERVORIO LOS ALGARROBOS'),
	('90214101', 'GASTOS GERENCIA DE INGENIERIA'),
	('90214201', 'GASTOS DE CONTROL OPERACIONAL '),
	('90214301', 'GASTOS DE PROCESO DE SUPERVISION DE POZOS'),
	('90321109', 'CAMARA DE BOMBEO CONDOMINIO CATACAOS');


--
-- Data for Name: contrato_vale; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.contrato_vale VALUES
	('PRUEBA0001', '00000000000', NULL, NULL, NULL, 'Registro ficticio de prueba', true);


--
-- Data for Name: estado_vale; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.estado_vale VALUES
	(0, 'EMITIDO'),
	(1, 'AUTORIZADO'),
	(2, 'CONSUMIDO'),
	(3, 'USADO'),
	(4, 'ANULADO');


--
-- Data for Name: localidad; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.localidad VALUES
	('01', 'ZONAL PIURA', '01'),
	('02', ' PIURA', '01'),
	('03', ' CATACAOS', '01'),
	('04', ' LAS LOMAS', '01'),
	('05', ' CASTILLA', '01'),
	('07', 'ZONAL CHULUCANAS', '04'),
	('08', ' CHULUCANAS', '04'),
	('09', ' MORROPON', '04'),
	('12', 'ZONAL PAITA', '05'),
	('13', ' PAITA', '05'),
	('14', ' AMOTAPE', '05'),
	('15', ' EL ARENAL', '05'),
	('16', ' COLAN', '05'),
	('17', ' LA HUACA', '05'),
	('18', ' TAMARINDO', '05'),
	('19', ' VICHAYAL', '05'),
	('20', ' VIVIATE', '05'),
	('21', ' PUEBLO NUEVO COLAN', '05'),
	('22', ' EL TAMBO', '05'),
	('23', ' MIRAMAR', '05'),
	('24', ' YACILA', '05'),
	('27', 'ZONAL SULLANA', '05'),
	('28', ' SULLANA', '05'),
	('30', ' LANCONES', '05'),
	('31', ' MARCAVELICA', '05'),
	('32', ' QUERECOTILLO', '05'),
	('33', ' SALITRAL', '05'),
	('36', 'ZONAL TALARA', '05'),
	('37', ' TALARA-PARIÑAS', '05'),
	('38', ' NEGRITOS', '05'),
	('39', ' MANCORA', '05'),
	('40', ' LOS ORGANOS', '05'),
	('41', ' EL ALTO', '05'),
	('46', 'SEDE CENTRAL', '01'),
	('47', 'ZONAL SECHURA', '08'),
	('48', ' SECHURA', '08'),
	('49', ' VICE', '08');


--
-- Data for Name: logis_contrato_vale; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: logis_vales; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.logis_vales VALUES
	('0001-09-11-2026', '05', '14', '00000000000', 'PRUEBA0001', '99999990', '2026-11-09 09:03:53.571973', NULL, NULL, NULL, NULL, NULL, 0, 'VALE FICTICIO DE PRUEBA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, true),
	('0002-09-11-2026', '05', '14', '00000000000', 'PRUEBA0001', '99999990', '2026-11-09 09:04:10.143756', NULL, NULL, NULL, NULL, NULL, 0, 'VALE FICTICIO DE PRUEBA CONCURRENTE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, true),
	('0003-09-11-2026', '05', '14', '00000000000', 'PRUEBA0001', '99999990', '2026-11-09 09:04:10.14512', NULL, NULL, NULL, NULL, NULL, 0, 'VALE FICTICIO DE PRUEBA CONCURRENTE', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, false, true),
	('0004-09-11-2026', '01', '05', '20102931387', NULL, '99999990', '2026-11-09 09:22:49.161013', '14ijuf', 2.00, 40.00, '90211212', NULL, 0, 'Todo bien', NULL, NULL, NULL, NULL, NULL, 'pepito', NULL, NULL, NULL, NULL, false, true);


--
-- Data for Name: persona; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.persona VALUES
	(-1000000, 'TRABAJADOR', 'FICTICIO', 'DE PRUEBA'),
	(-1000001, 'TRABAJADOR 01', 'FICTICIO', 'PRUEBA'),
	(-1000002, 'TRABAJADOR 02', 'FICTICIO', 'PRUEBA'),
	(-1000003, 'TRABAJADOR 03', 'FICTICIO', 'PRUEBA'),
	(-1000004, 'TRABAJADOR 04', 'FICTICIO', 'PRUEBA'),
	(-1000005, 'TRABAJADOR 05', 'FICTICIO', 'PRUEBA'),
	(-1000006, 'TRABAJADOR 06', 'FICTICIO', 'PRUEBA'),
	(-1000007, 'TRABAJADOR 07', 'FICTICIO', 'PRUEBA'),
	(-1000008, 'TRABAJADOR 08', 'FICTICIO', 'PRUEBA'),
	(-1000009, 'TRABAJADOR 09', 'FICTICIO', 'PRUEBA');


--
-- Data for Name: proveedor; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.proveedor VALUES
	('20100032458', 'GRIFOSA S.A.C.'),
	('20100075858', 'GRFO SAN INGNACIO SAC.'),
	('20102931387', 'GRIFO VIGMA SRL.'),
	('20102995946', 'GRIFO AVILA S.C.R.LTDA.'),
	('20172425632', 'GRIFOS MORI SOCIEDAD ANONIMA CERRADA.'),
	('00000000000', 'PROVEEDOR FICTICIO DE PRUEBA');


--
-- Data for Name: trabajador; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.trabajador VALUES
	('99999990', -1000000, true, NULL, NULL),
	('99999981', -1000001, true, NULL, NULL),
	('99999982', -1000002, true, NULL, NULL),
	('99999983', -1000003, true, NULL, NULL),
	('99999984', -1000004, true, NULL, NULL),
	('99999985', -1000005, true, NULL, NULL),
	('99999986', -1000006, true, NULL, NULL),
	('99999987', -1000007, true, NULL, NULL),
	('99999988', -1000008, true, NULL, NULL),
	('99999989', -1000009, true, NULL, NULL);


--
-- Data for Name: unidad_maquinaria; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.unidad_maquinaria VALUES
	(1, 'UNIDAD FICTICIA DE PRUEBA', 'VEHICULO DE PRUEBA', 'FICT-01');


--
-- Data for Name: unidad_organizativa; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.unidad_organizativa VALUES
	('0710', 'GERENCIA DE INGENIERIA', true),
	('0790', 'SUBGERENCIA OBRAS', true),
	('0791', 'SUBGERENCIA ESTUDIOS Y PROYECTOS', true),
	('0792', 'SUBGERENCIA SUPERVISION DE OBRAS', true),
	('0800', 'GERENCIA DE OPERACIONES', true),
	('0810', 'JEFATURA ZONAL PIURA', true),
	('0820', 'COORDINACION COMERCIAL PIURA', true),
	('0826', 'EQUIPO FUNCIONAL PROCESO ATENCION AL CLIENTE PIURA', true),
	('0830', 'DEPARTAMENTO ADMINISTRATIVO-PAITA', true),
	('0840', 'COORDINACION OPERACION Y MANTENIMIENTO', true);


--
-- Data for Name: vales; Type: TABLE DATA; Schema: public; Owner: -
--



--
-- Data for Name: zonal; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.zonal VALUES
	('01', 'PIURA'),
	('02', 'CHULUCANAS'),
	('03', 'PAITA'),
	('04', 'SULLANA'),
	('05', 'TALARA'),
	('08', 'SECHURA');


--
-- Name: persona_codigo_persona_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.persona_codigo_persona_seq', 1, false);


--
-- Name: unidad_maquinaria_codigo_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.unidad_maquinaria_codigo_seq', 1, true);


--
-- Name: centro_costo centro_costo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.centro_costo
    ADD CONSTRAINT centro_costo_pkey PRIMARY KEY (cod_centro_costo);


--
-- Name: contrato_vale contrato_vale_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contrato_vale
    ADD CONSTRAINT contrato_vale_pkey PRIMARY KEY (cod_contrato);


--
-- Name: estado_vale estado_vale_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.estado_vale
    ADD CONSTRAINT estado_vale_pkey PRIMARY KEY (codigo);


--
-- Name: localidad localidad_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localidad
    ADD CONSTRAINT localidad_pkey PRIMARY KEY (id_localidad);


--
-- Name: logis_contrato_vale logis_contrato_vale_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_contrato_vale
    ADD CONSTRAINT logis_contrato_vale_pkey PRIMARY KEY (cod_contrato);


--
-- Name: logis_vales logis_vales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT logis_vales_pkey PRIMARY KEY (codigo_vale);


--
-- Name: persona persona_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT persona_pkey PRIMARY KEY (codigo_persona);


--
-- Name: proveedor proveedor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.proveedor
    ADD CONSTRAINT proveedor_pkey PRIMARY KEY (cod_proveedor);


--
-- Name: trabajador trabajador_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajador
    ADD CONSTRAINT trabajador_pkey PRIMARY KEY (dni);


--
-- Name: unidad_maquinaria unidad_maquinaria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.unidad_maquinaria
    ADD CONSTRAINT unidad_maquinaria_pkey PRIMARY KEY (codigo);


--
-- Name: unidad_organizativa unidad_organizativa_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.unidad_organizativa
    ADD CONSTRAINT unidad_organizativa_pkey PRIMARY KEY (cod_uni_organizativa);


--
-- Name: vales vales_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT vales_pkey PRIMARY KEY (codigo_vale);


--
-- Name: zonal zonal_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.zonal
    ADD CONSTRAINT zonal_pkey PRIMARY KEY (id_zona);


--
-- Name: contrato_vale fk_contrato_proveedor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contrato_vale
    ADD CONSTRAINT fk_contrato_proveedor FOREIGN KEY (ruc) REFERENCES public.proveedor(cod_proveedor);


--
-- Name: logis_contrato_vale fk_contrato_proveedor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_contrato_vale
    ADD CONSTRAINT fk_contrato_proveedor FOREIGN KEY (ruc) REFERENCES public.proveedor(cod_proveedor);


--
-- Name: localidad fk_localidad_zona; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.localidad
    ADD CONSTRAINT fk_localidad_zona FOREIGN KEY (id_zona) REFERENCES public.zonal(id_zona);


--
-- Name: trabajador fk_trabajador_centro; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajador
    ADD CONSTRAINT fk_trabajador_centro FOREIGN KEY (centro_costo) REFERENCES public.centro_costo(cod_centro_costo);


--
-- Name: trabajador fk_trabajador_persona; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajador
    ADD CONSTRAINT fk_trabajador_persona FOREIGN KEY (codigo_persona) REFERENCES public.persona(codigo_persona);


--
-- Name: trabajador fk_trabajador_unidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.trabajador
    ADD CONSTRAINT fk_trabajador_unidad FOREIGN KEY (cod_uni_organizativa) REFERENCES public.unidad_organizativa(cod_uni_organizativa);


--
-- Name: logis_vales fk_vale_centrocosto; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_centrocosto FOREIGN KEY (cod_centrocosto) REFERENCES public.centro_costo(cod_centro_costo);


--
-- Name: logis_vales fk_vale_contrato; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_contrato FOREIGN KEY (nrocontrato) REFERENCES public.contrato_vale(cod_contrato);


--
-- Name: logis_vales fk_vale_localidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_localidad FOREIGN KEY (cod_localidad) REFERENCES public.localidad(id_localidad);


--
-- Name: logis_vales fk_vale_proveedor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_proveedor FOREIGN KEY (cod_proveedor) REFERENCES public.proveedor(cod_proveedor);


--
-- Name: logis_vales fk_vale_trabajador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_trabajador FOREIGN KEY (cod_trabajador) REFERENCES public.trabajador(dni);


--
-- Name: logis_vales fk_vale_unidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_unidad FOREIGN KEY (codigo_unidad) REFERENCES public.unidad_maquinaria(codigo);


--
-- Name: logis_vales fk_vale_zonal; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.logis_vales
    ADD CONSTRAINT fk_vale_zonal FOREIGN KEY (cod_zonal) REFERENCES public.zonal(id_zona);


--
-- Name: vales fk_vales_centrocosto; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_centrocosto FOREIGN KEY (cod_centrocosto) REFERENCES public.centro_costo(cod_centro_costo);


--
-- Name: vales fk_vales_contrato; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_contrato FOREIGN KEY (nrocontrato) REFERENCES public.contrato_vale(cod_contrato);


--
-- Name: vales fk_vales_localidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_localidad FOREIGN KEY (cod_localidad) REFERENCES public.localidad(id_localidad);


--
-- Name: vales fk_vales_proveedor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_proveedor FOREIGN KEY (cod_proveedor) REFERENCES public.proveedor(cod_proveedor);


--
-- Name: vales fk_vales_trabajador; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_trabajador FOREIGN KEY (cod_trabajador) REFERENCES public.trabajador(dni);


--
-- Name: vales fk_vales_unidad; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_unidad FOREIGN KEY (codigo_unidad_movil) REFERENCES public.unidad_maquinaria(codigo);


--
-- Name: vales fk_vales_zonal; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vales
    ADD CONSTRAINT fk_vales_zonal FOREIGN KEY (cod_zonal) REFERENCES public.zonal(id_zona);


--
-- PostgreSQL database dump complete
--
