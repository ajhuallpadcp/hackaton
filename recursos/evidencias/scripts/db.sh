#!/usr/bin/env bash
# Uso: db.sh <base> "<consulta o -i archivo>"  — lee las credenciales de appsettings.Development.json SIN imprimirlas.
CFG="/d/HACKATON/Hackathon-Back-PV/src/DataConsulting.PuntoVentaComercial.API/appsettings.Development.json"
LINE=$(grep -m1 '"MasterConnection"' "$CFG")
export SQLCMDSERVER=$(echo "$LINE" | sed -E 's/.*(Server|Data Source)=([^;"]*).*/\2/')
export SQLCMDUSER=$(echo "$LINE" | sed -E 's/.*(User Id|User ID|UID)=([^;"]*).*/\2/')
export SQLCMDPASSWORD=$(echo "$LINE" | sed -E 's/.*(Password|PWD)=([^;"]*).*/\2/')
DB="$1"; shift
if [ "$1" = "-i" ]; then
  sqlcmd -C -W -b -d "$DB" -i "$2"
else
  sqlcmd -C -W -b -d "$DB" -Q "$1"
fi
