-- Canonical clinic area taxonomy. Known legacy values are preserved as
-- specialties where they represented a medical specialty instead of an area.

update clinic_members
set specialties = array(
  select case
    when lower(trim(value)) in ('clinica geral', 'clínica geral')
      then 'Clínica Geral'
    when lower(trim(value)) = 'dermatologia'
      then 'Dermatologia'
    else trim(value)
  end
  from unnest(specialties) as value
)
where exists (
  select 1
  from unnest(specialties) as value
  where lower(trim(value)) in ('clinica geral', 'clínica geral', 'dermatologia')
);

update clinic_members
set specialties = array_append(
      specialties,
      case lower(trim(area_id))
        when 'clinica_geral' then 'Clínica Geral'
        when 'clínica geral' then 'Clínica Geral'
        when 'dermatologia' then 'Dermatologia'
      end
    )
where lower(trim(area_id)) in ('clinica_geral', 'clínica geral', 'dermatologia')
  and not exists (
    select 1
    from unnest(specialties) as value
    where (
      lower(trim(area_id)) in ('clinica_geral', 'clínica geral')
      and lower(trim(value)) in ('clinica geral', 'clínica geral')
    ) or (
      lower(trim(area_id)) = 'dermatologia'
      and lower(trim(value)) = 'dermatologia'
    )
  );

update clinics
set assistant_specialties = array_append(
      assistant_specialties,
      case lower(trim(assistant_area))
        when 'clinica_geral' then 'Clínica Geral'
        when 'clínica geral' then 'Clínica Geral'
        when 'dermatologia' then 'Dermatologia'
      end
    )
where lower(trim(assistant_area)) in (
    'clinica_geral',
    'clínica geral',
    'dermatologia'
  )
  and not exists (
    select 1
    from unnest(assistant_specialties) as value
    where (
      lower(trim(assistant_area)) in ('clinica_geral', 'clínica geral')
      and lower(trim(value)) in ('clinica geral', 'clínica geral')
    ) or (
      lower(trim(assistant_area)) = 'dermatologia'
      and lower(trim(value)) = 'dermatologia'
    )
  );

update clinic_members
set area_id = case lower(trim(area_id))
  when 'medicine' then 'medicina'
  when 'medical' then 'medicina'
  when 'medico' then 'medicina'
  when 'médico' then 'medicina'
  when 'clinica_geral' then 'medicina'
  when 'clínica geral' then 'medicina'
  when 'dermatologia' then 'medicina'
  when 'nutrition' then 'nutricao'
  when 'nutritionist' then 'nutricao'
  when 'nutrição' then 'nutricao'
  when 'psychology' then 'psicologia'
  when 'psychologist' then 'psicologia'
  when 'dentistry' then 'odontologia'
  when 'dental' then 'odontologia'
  when 'physiotherapy' then 'fisioterapia'
  when 'physical_therapy' then 'fisioterapia'
  when 'aesthetics' then 'estetica'
  when 'aesthetic' then 'estetica'
  when 'estética' then 'estetica'
  else area_id
end
where area_id is not null;

update clinics
set assistant_area = case lower(trim(assistant_area))
  when 'medicine' then 'medicina'
  when 'medical' then 'medicina'
  when 'medico' then 'medicina'
  when 'médico' then 'medicina'
  when 'clinica_geral' then 'medicina'
  when 'clínica geral' then 'medicina'
  when 'dermatologia' then 'medicina'
  when 'nutrition' then 'nutricao'
  when 'nutritionist' then 'nutricao'
  when 'nutrição' then 'nutricao'
  when 'psychology' then 'psicologia'
  when 'psychologist' then 'psicologia'
  when 'dentistry' then 'odontologia'
  when 'dental' then 'odontologia'
  when 'physiotherapy' then 'fisioterapia'
  when 'physical_therapy' then 'fisioterapia'
  when 'aesthetics' then 'estetica'
  when 'aesthetic' then 'estetica'
  when 'estética' then 'estetica'
  else assistant_area
end
where assistant_area is not null;

alter table clinic_members
  drop constraint if exists clinic_members_area_id_check;

alter table clinic_members
  add constraint clinic_members_area_id_check
  check (
    area_id is null
    or area_id in (
      'medicina',
      'nutricao',
      'psicologia',
      'odontologia',
      'fisioterapia',
      'estetica'
    )
  )
  not valid;

alter table clinics
  drop constraint if exists clinics_assistant_area_check;

alter table clinics
  add constraint clinics_assistant_area_check
  check (
    assistant_area is null
    or assistant_area in (
      'medicina',
      'nutricao',
      'psicologia',
      'odontologia',
      'fisioterapia',
      'estetica'
    )
  )
  not valid;
