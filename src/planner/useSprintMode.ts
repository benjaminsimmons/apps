import { useState } from 'react'

export function useSprintMode(): [boolean, (on: boolean) => void] {
  const [isOn, setIsOn] = useState(() => localStorage.getItem('planner-sprint-mode') === '1')
  
  const setSprintMode = (on: boolean) => {
    if (on) {
      localStorage.setItem('planner-sprint-mode', '1')
    } else {
      localStorage.removeItem('planner-sprint-mode')
    }
    setIsOn(on)
  }
  
  return [isOn, setSprintMode]
}
