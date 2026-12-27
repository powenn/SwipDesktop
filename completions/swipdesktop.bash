# bash completion for swipdesktop
_swipdesktop() {
  local cur=${COMP_WORDS[COMP_CWORD]}
  if [ "$COMP_CWORD" -eq 1 ]; then
    COMPREPLY=($(compgen -W "start open stop restart share status log reset" -- "$cur"))
  elif [ "$COMP_CWORD" -eq 2 ] && [ "${COMP_WORDS[1]}" = share ]; then
    COMPREPLY=($(compgen -W "off 30 60" -- "$cur"))
  fi
}
complete -F _swipdesktop swipdesktop
