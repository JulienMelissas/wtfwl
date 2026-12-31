import React from 'react'
import {
  Link,
} from 'react-router-dom'

import Temp from '../partials/temp'

const Day = ({...props}) => {
  // Noon, so the time zone can't push it onto another day
  let day = new Date(`${props.data.date}T12:00:00`).toLocaleDateString('en-US', {weekday: 'long'})
  let summary = props.data.summary
  let temperatureHigh = props.data.high
  let temperatureLow = props.data.low

  return (
    <p className="day">
      {day}: {summary}<br/>
      <small>High: <Temp temp={temperatureHigh} showDegrees/> | Low: <Temp temp={temperatureLow} showDegrees/></small>
    </p>
  )
}

const PlayByPlay = ({...props}) => {
  // Set our variables
  let days = props.data.days

  // Return the template
  return (
    <div className="view--play-by-play">
      <h1>Here, just have it</h1>
      {days.map((day, key) => {
        return <Day key={key} data={day} tomorrow={key === 0} />
      })}

      <footer>
        <p className="small"><Link to={`/${props.match.params.latitude}/${props.match.params.longitude}/forecast`}>Details Suck.</Link></p>
        <p className="small"><Link to="/">I moved.</Link></p>
      </footer>
    </div>
  )
}

export default PlayByPlay